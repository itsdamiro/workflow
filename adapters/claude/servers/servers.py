#!/usr/bin/env python3
"""Start, stop and report the servers a project lists in .claude/servers.json (ADR 033).

Usage: servers.py <folder> status | start <name> | stop <name> [--any] | open <name>

Every command prints the servers of the project that holds <folder> as JSON: name, logo, port, state (on, starting, off,
error), own (this script started it) and reason. `stop` leaves a server started elsewhere alone unless --any is given.
The process id and the output of each server are kept in $SERVERS_STATE, else ~/.local/state/workflow-servers.
"""
import contextlib
import fcntl
import hashlib
import json
import os
import re
import signal
import socket
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

READY_SECONDS = 30  # how long a server with a port may take to answer
SETTLE_SECONDS = 4  # one without a port counts as started once it has lived this long
STOP_SECONDS = 4  # the wait after each signal


def find_project(folder):
    """The nearest folder at or above `folder` with a list. Never the home folder: its .claude is the assistant's own."""
    home = Path.home().resolve()
    here = Path(folder).resolve()
    for candidate in (here, *here.parents):
        if candidate == home:
            return None
        if (candidate / ".claude" / "servers.json").is_file():
            return candidate
    return None


def load(root):
    servers = json.loads((root / ".claude" / "servers.json").read_text())
    for server in servers:
        command = server["command"]
        if not (isinstance(server["name"], str) and isinstance(command, list) and command and all(isinstance(word, str) for word in command)):
            raise ValueError("each server needs a name and a command, the command as a list of words")
    if len({server["name"] for server in servers}) != len(servers):
        raise ValueError("two servers have the same name")
    return servers


def ps(*args):
    # Start times are compared as text, so they must not follow the time zone or the language of whoever asks.
    # Not plain "C": there ps writes a letter such as é as a code, and a command line that holds one is not recognised.
    env = {**os.environ, "TZ": "UTC", "LC_ALL": "C.UTF-8"}
    return subprocess.run(["ps", *args], capture_output=True, text=True, errors="replace", env=env).stdout


def started_at(pid):
    """When `pid` started, or "" when it is not running. With the pid it names one process, as a pid is used again."""
    state, _, start = ps("-o", "stat=,lstart=", "-p", str(pid)).strip().partition(" ")
    return "" if state.startswith("Z") else start.strip()


def is_group_alive(pid):
    """Whether anything still runs in the process group that `pid` leads or led."""
    rows = (row.split() for row in ps("-ax", "-o", "pgid=,stat=").splitlines())
    return any(group == str(pid) and not state.startswith("Z") for group, state in rows)


def is_inside(pid, root):
    """Whether the process runs from the project's folder or one below it."""
    out = subprocess.run(["lsof", "-a", "-p", str(pid), "-d", "cwd", "-Fn"], capture_output=True, text=True).stdout
    folder = next((line[1:] for line in out.splitlines() if line.startswith("n")), None)
    return folder is not None and Path(folder).resolve().is_relative_to(root)


def answers(port):
    for host in ("127.0.0.1", "::1"):  # a development server may listen on one of the two alone
        with contextlib.suppress(OSError), socket.create_connection((host, port), timeout=0.5):
            return True
    return False


def wait_until(check, seconds):
    """Whether `check` came true in time."""
    deadline = time.monotonic() + seconds
    while not check():
        if time.monotonic() >= deadline:
            return False
        time.sleep(0.1)
    return True


def find_elsewhere(root, server):
    """The pid of this server when something else started it: by its port, else by how its command line ends."""
    if server.get("port"):
        if not answers(server["port"]):
            return None
        out = subprocess.run(["lsof", "-nP", f"-tiTCP:{server['port']}", "-sTCP:LISTEN"], capture_output=True, text=True).stdout
        pids = [int(pid) for pid in out.split()]
    else:
        program = os.path.basename(server["command"][0])
        # Python on macOS shows itself as ".../MacOS/Python", whatever name it was started by.
        name = r"[Pp]ython[\d.]*" if re.fullmatch(r"python[\d.]*", program) else re.escape(program)
        ending = re.compile(rf"(^|[/ ]){name}{re.escape(command_name(server)[len(program):])}$")
        rows = [row.split(None, 2) for row in ps("-axww", "-o", "pid=,ppid=,command=").splitlines()]
        found = {int(row[0]): int(row[1]) for row in rows if len(row) == 3 and ending.search(row[2].strip())}
        pids = [pid for pid in found if pid not in found.values()]  # `sh -c "... bot"` ends alike: take what it started
    return next((pid for pid in pids if pid != os.getpid() and is_inside(pid, root)), None)


def command_name(server):
    return " ".join([os.path.basename(server["command"][0]), *server["command"][1:]])


class Record:
    """What is remembered of one server between runs: its process, or why it failed."""

    def __init__(self, root, name):
        base = Path(os.environ.get("SERVERS_STATE") or Path.home() / ".local" / "state" / "workflow-servers")
        key = hashlib.sha256(f"{root}\0{name}".encode()).hexdigest()[:16]
        base.mkdir(parents=True, exist_ok=True, mode=0o700)  # a server's output may hold private things
        self.path, self.log, self.lock = (base / f"{key}.{end}" for end in ("json", "log", "lock"))

    def read(self):
        """Empty when nothing is known, and after a restart of the machine: a server that died with it is off."""
        try:
            data = json.loads(self.path.read_text())
        except (OSError, ValueError):
            return {}
        return data if data.get("boot") == started_at(1) else {}

    def write(self, **data):
        fresh = self.path.with_suffix(".new")
        fresh.write_text(json.dumps({"boot": started_at(1), **data}))
        fresh.replace(self.path)

    def forget(self):
        self.path.unlink(missing_ok=True)

    @contextlib.contextmanager
    def held(self):
        """One start or stop of a server at a time, across sessions."""
        with open(self.lock, "w") as file:
            fcntl.flock(file, fcntl.LOCK_EX)
            yield


def last_words(record, server):
    """The last line a server wrote, without its own name in front, cut to its first sentence."""
    try:
        lines = [line.strip() for line in record.log.read_text(errors="replace").splitlines() if line.strip()]
    except OSError:
        lines = []
    if not lines:
        return "it stopped without a message"
    line = re.sub(r"\x1b\[[0-9;]*m", "", lines[-1]).removeprefix(command_name(server) + ": ")
    sentence = re.split(r"(?<=[^.])\. ", line)[0].rstrip(".")
    return sentence if len(sentence) <= 60 else sentence[:59].rstrip() + "…"


def look(root, server):
    """(state, own, reason, pid) of one server, now."""
    record = Record(root, server["name"])
    known = record.read()
    if known.get("start") and started_at(known["pid"]) == known["start"]:  # no start time: it was gone before we looked
        is_ready = not server.get("port") or answers(server["port"])
        return ("on" if is_ready else "starting"), True, "", known["pid"]
    pid = find_elsewhere(root, server)
    if pid:
        return "on", False, "", pid
    if known:
        return "error", False, known.get("reason") or last_words(record, server), None
    return "off", False, "", None


def start(root, server):
    record = Record(root, server["name"])
    with record.held():
        if look(root, server)[0] in ("on", "starting"):
            return
        port = server.get("port")
        if port and answers(port):
            return record.write(reason=f"port {port} is in use")
        folder = root / server.get("cwd", ".")
        if not folder.is_dir():  # or the error below would blame the program
            return record.write(reason=f"no such folder: {server['cwd']}")
        try:
            with open(record.log, "w") as log:
                child = subprocess.Popen(
                    server["command"], cwd=folder, stdin=subprocess.DEVNULL, stdout=log, stderr=log, start_new_session=True,
                    # A child inherits an ignored Ctrl-C, and then `stop` could only end it the hard way.
                    preexec_fn=lambda: signal.signal(signal.SIGINT, signal.SIG_DFL),
                )
        except OSError as error:
            return record.write(reason=f"{error.strerror}: {server['command'][0]}")
        record.write(pid=child.pid, start=started_at(child.pid))
        wait_until(lambda: child.poll() is not None or (port and answers(port)), READY_SECONDS if port else SETTLE_SECONDS)


def stop(root, server, is_any):
    record = Record(root, server["name"])
    with record.held():
        _, own, _, pid = look(root, server)
        if pid is None:
            return record.forget()  # a press on a failed server that is not to be tried again
        if not own and not is_any:
            return
        born = started_at(pid)

        def is_alive():  # of its own servers the whole group: npm goes at once and leaves the server it started
            return is_group_alive(pid) if own else started_at(pid) == born

        send = os.killpg if own else os.kill  # its own process group, or the one process of somebody else's
        # Ctrl-C lets a server close its connections; a second one tells most to stop waiting for them.
        for sign in (signal.SIGINT, signal.SIGINT, signal.SIGTERM, *([signal.SIGKILL] if own else [])):
            with contextlib.suppress(ProcessLookupError, PermissionError):  # macOS refuses a group that has just ended
                send(pid, sign)
            if wait_until(lambda: not is_alive(), STOP_SECONDS):
                return record.forget()


def report(root, servers):
    rows = []
    for server in servers:
        state, own, reason, _ = look(root, server)
        rows.append({
            "name": server["name"], "logo": server.get("logo", ""), "port": server.get("port"),
            "state": state, "own": own, "reason": reason,
        })
    return rows


def main(argv):
    if len(argv) < 2 or argv[1] not in ("status", "start", "stop", "open") or (argv[1] != "status" and len(argv) < 3):
        print(__doc__, file=sys.stderr)
        return 2
    root = find_project(argv[0])
    if root is None:
        print("[]")
        return 0
    try:
        servers = load(root)
    except (OSError, ValueError, KeyError, TypeError) as error:
        print(f"{root / '.claude' / 'servers.json'}: {error}", file=sys.stderr)
        return 1
    if argv[1] != "status":
        server = next((server for server in servers if server["name"] == argv[2]), None)
        if server is None:
            print(f"no server is called {argv[2]}", file=sys.stderr)
            return 1
        if argv[1] == "start":
            start(root, server)
        elif argv[1] == "stop":
            stop(root, server, "--any" in argv[3:])
        elif server.get("port"):
            webbrowser.open(f"http://localhost:{server['port']}")
    print(json.dumps(report(root, servers)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
