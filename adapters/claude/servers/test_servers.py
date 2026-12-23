"""Tests for servers.py with real processes in throwaway projects.

Run: python3 adapters/claude/servers/test_servers.py, each test in a process of its own and several at a time, since most
of the time goes to waiting for servers. `python3 -m unittest discover -s adapters/claude/servers` runs them one by one.
"""
import json
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest import mock

import servers

HERE = Path(__file__).resolve().parent
# The real script with shorter waits, so the suite does not sit through the ones a person never notices.
FAST = f"import sys; sys.path.insert(0, {str(HERE)!r}); import servers; servers.SETTLE_SECONDS = 1.5; servers.STOP_SECONDS = 1; sys.exit(servers.main(sys.argv[1:]))"
RUN = [sys.executable, "-c", FAST]
WEB = "import socketserver,sys; socketserver.TCPServer(('127.0.0.1', int(sys.argv[1])), socketserver.BaseRequestHandler).serve_forever()"


def free_port():
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


class Servers(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve() / "project"
        (self.root / ".claude").mkdir(parents=True)
        self.state = Path(temp.name) / "state"
        self.port = free_port()
        self.write("bot", "import time; print('up', flush=True); time.sleep(60)")
        self.write("web.py", WEB, is_script=False)
        self.servers = [
            {"name": "Web", "logo": "vite", "command": [sys.executable, "web.py", str(self.port)], "port": self.port},
            {"name": "Bot", "logo": "slack", "command": ["./bot", "serve"]},
        ]
        self.save()
        self.addCleanup(lambda: [self.run_it("stop", server["name"]) for server in self.servers])

    def write(self, name, code, is_script=True):
        path = self.root / name
        path.write_text(f"#!{sys.executable}\n{code}\n" if is_script else code)
        path.chmod(0o755)

    def save(self):
        (self.root / ".claude" / "servers.json").write_text(json.dumps(self.servers))

    def run_it(self, *args, folder=None):
        env = {**os.environ, "SERVERS_STATE": str(self.state)}
        done = subprocess.run(
            [*RUN, folder or self.root, *args], capture_output=True, text=True, env=env, timeout=60
        )
        self.error = done.stderr
        return {row["name"]: row for row in json.loads(done.stdout)} if done.returncode == 0 else done.returncode

    def pid_of(self, name):
        with mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            return servers.Record(self.root, name).read().get("pid")

    def by_hand(self, *command, cwd=None):
        child = subprocess.Popen(command, cwd=cwd or self.root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        self.addCleanup(child.wait)
        self.addCleanup(child.kill)
        return child

    def start_and_fail(self, name):
        self.run_it("start", name)  # the first run of a new file can take longer than the shortened wait
        self.wait_for(lambda: self.run_it("status")[name]["state"] == "error")
        return self.run_it("status")[name]

    def wait_for(self, check):
        deadline = time.monotonic() + 10
        while time.monotonic() < deadline:
            if check():
                return
            time.sleep(0.1)
        self.fail("it did not happen in ten seconds")

    def test_both_kinds_start_and_stop(self):
        self.assertEqual([row["state"] for row in self.run_it("status").values()], ["off", "off"])
        rows = self.run_it("start", "Web")
        self.assertEqual((rows["Web"]["state"], rows["Web"]["own"], rows["Bot"]["state"]), ("on", True, "off"))
        self.assertTrue(servers.answers(self.port))
        rows = self.run_it("start", "Bot")
        self.assertEqual((rows["Bot"]["state"], rows["Bot"]["own"]), ("on", True))
        rows = self.run_it("stop", "Web")
        self.assertEqual((rows["Web"]["state"], rows["Bot"]["state"]), ("off", "on"))
        self.assertFalse(servers.answers(self.port))
        self.assertEqual(self.run_it("stop", "Bot")["Bot"]["state"], "off")

    def test_a_server_has_a_session_of_its_own(self):
        self.run_it("start", "Bot")
        self.assertEqual(os.getsid(self.pid_of("Bot")), self.pid_of("Bot"))

    def test_a_second_start_starts_nothing(self):
        self.run_it("start", "Bot")
        first = self.pid_of("Bot")
        self.run_it("start", "Bot")
        self.assertEqual(self.pid_of("Bot"), first)

    def test_two_starts_at_once_start_one(self):
        self.write("bot", "import os,time; open('starts', 'a').write('x'); time.sleep(60)")
        env = {**os.environ, "SERVERS_STATE": str(self.state)}
        runs = [subprocess.Popen([*RUN, self.root, "start", "Bot"], env=env, stdout=subprocess.DEVNULL) for _ in "ab"]
        self.assertEqual([run.wait(30) for run in runs], [0, 0])
        self.assertEqual((self.root / "starts").read_text(), "x")

    def test_a_refusal_is_an_error_with_its_reason(self):
        self.write("bot", "import sys; sys.exit(\"bot serve: Slack is switched off in the settings. Switch it on there, then run this again.\")")
        row = self.start_and_fail("Bot")
        self.assertEqual((row["state"], row["reason"]), ("error", "Slack is switched off in the settings"))
        self.write("bot", "import time; time.sleep(60)")
        self.assertEqual(self.run_it("start", "Bot")["Bot"]["state"], "on")

    def test_a_server_that_is_gone_at_once_is_an_error(self):
        (self.root / "bot").write_text("#!/bin/sh\necho token missing\nexit 1\n")
        with mock.patch.object(servers, "started_at", side_effect=lambda pid: "boot" if pid == 1 else ""), \
                mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            servers.start(self.root, self.servers[1])
            self.assertEqual(servers.look(self.root, self.servers[1])[::2], ("error", "token missing"))

    def test_a_record_holds_in_another_time_zone_and_language(self):
        self.run_it("start", "Bot")
        with mock.patch.dict(os.environ, {"TZ": "Asia/Tokyo", "LC_ALL": "fr_FR.UTF-8"}):
            self.assertTrue(self.run_it("status")["Bot"]["own"])

    def test_what_a_wrapper_started_is_stopped_with_it(self):
        self.write("bot", "import signal,time; signal.signal(signal.SIGINT, signal.SIG_IGN); open('ready', 'w').close(); time.sleep(60)")
        self.write("npm", "import os,signal,subprocess\nsignal.signal(signal.SIGINT, lambda *_: os._exit(0))\nsubprocess.run(['./bot', 'inner'])")
        self.servers[1]["command"] = ["./npm"]
        self.save()
        self.run_it("start", "Bot")
        self.wait_for((self.root / "ready").exists)
        pid = self.pid_of("Bot")
        self.assertEqual(self.run_it("stop", "Bot")["Bot"]["state"], "off")
        self.assertFalse(servers.is_group_alive(pid))

    def test_a_group_that_has_just_ended_is_no_error(self):
        self.run_it("start", "Bot")
        pid = self.pid_of("Bot")
        self.addCleanup(os.killpg, pid, signal.SIGKILL)
        with mock.patch.object(servers.os, "killpg", side_effect=PermissionError), mock.patch.object(servers, "STOP_SECONDS", 0), \
                mock.patch.object(servers, "is_group_alive", return_value=False), mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            servers.stop(self.root, self.servers[1], False)
        self.assertIsNone(self.pid_of("Bot"))

    def test_a_python_program_started_by_hand_shows(self):
        self.servers[1]["command"] = ["python3", "bot", "serve"]
        self.save()
        self.by_hand(sys.executable, "bot", "serve")
        self.wait_for(lambda: self.run_it("status")["Bot"]["state"] == "on")

    def test_the_server_is_taken_and_not_the_shell_around_it(self):
        shell = self.by_hand("sh", "-c", "./bot serve; : ./bot serve")
        with mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            self.wait_for(lambda: servers.find_elsewhere(self.root, self.servers[1]) not in (None, shell.pid))
            os.kill(servers.find_elsewhere(self.root, self.servers[1]), signal.SIGKILL)

    def test_a_server_that_dies_later_is_an_error(self):
        self.run_it("start", "Bot")
        os.kill(self.pid_of("Bot"), signal.SIGKILL)
        self.wait_for(lambda: self.run_it("status")["Bot"]["state"] == "error")
        self.assertEqual(self.run_it("status")["Bot"]["reason"], "up")
        self.assertEqual(self.run_it("stop", "Bot")["Bot"]["state"], "off")

    def test_a_long_or_missing_reason(self):
        self.write("bot", "import sys; sys.exit('x' * 200)")
        self.assertEqual(self.start_and_fail("Bot")["reason"], "x" * 59 + "…")
        self.write("bot", "import sys; sys.exit(1)")
        self.assertEqual(self.start_and_fail("Bot")["reason"], "it stopped without a message")

    def test_a_command_that_is_not_there(self):
        self.servers[1]["command"] = ["./gone"]
        self.save()
        row = self.run_it("start", "Bot")["Bot"]
        self.assertEqual((row["state"], row["reason"]), ("error", "No such file or directory: ./gone"))

    def test_a_port_taken_by_another_folder(self):
        with tempfile.TemporaryDirectory() as other:
            self.by_hand(sys.executable, "-c", WEB, str(self.port), cwd=other)
            self.wait_for(lambda: servers.answers(self.port))
            self.assertEqual(self.run_it("status")["Web"]["state"], "off")
            row = self.run_it("start", "Web")["Web"]
            self.assertEqual((row["state"], row["reason"]), ("error", f"port {self.port} is in use"))

    def test_servers_started_by_hand_show_and_are_not_stopped_unasked(self):
        web = self.by_hand(sys.executable, "web.py", str(self.port))
        bot = self.by_hand("./bot", "serve")
        self.wait_for(lambda: all(row["state"] == "on" for row in self.run_it("status").values()))
        self.assertEqual([row["own"] for row in self.run_it("status").values()], [False, False])
        for name, child in (("Web", web), ("Bot", bot)):
            self.assertEqual(self.run_it("stop", name)[name]["state"], "on")
            self.assertIsNone(child.poll())
            child_gone = subprocess.Popen(  # reaps the child while the stop waits for it to go
                [*RUN, self.root, "stop", name, "--any"],
                env={**os.environ, "SERVERS_STATE": str(self.state)}, stdout=subprocess.DEVNULL,
            )
            child.wait(20)
            self.assertEqual(child_gone.wait(20), 0)
            self.assertEqual(self.run_it("status")[name]["state"], "off")

    def test_a_command_that_only_looks_alike_is_not_the_server(self):
        self.by_hand("./bot", "serve", "manifest")
        with tempfile.TemporaryDirectory() as other:
            self.by_hand(self.root / "bot", "serve", cwd=other)
            time.sleep(0.5)
            self.assertEqual(self.run_it("status")["Bot"]["state"], "off")

    def test_a_server_that_ignores_ctrl_c_is_still_stopped(self):
        self.write("bot", "import signal,time\nfor s in (signal.SIGINT, signal.SIGTERM): signal.signal(s, signal.SIG_IGN)\ntime.sleep(90)")
        self.run_it("start", "Bot")
        pid = self.pid_of("Bot")
        self.assertEqual(self.run_it("stop", "Bot")["Bot"]["state"], "off")
        self.assertEqual(servers.started_at(pid), "")

    def test_ctrl_c_comes_first_even_when_the_caller_ignores_it(self):
        self.addCleanup(signal.signal, signal.SIGINT, signal.signal(signal.SIGINT, signal.SIG_IGN))
        self.write("bot", "import time\ntry:\n    open('ready', 'w').close()\n    time.sleep(60)\nexcept KeyboardInterrupt: open('goodbye', 'w').close()")
        self.run_it("start", "Bot")
        self.wait_for((self.root / "ready").exists)
        self.run_it("stop", "Bot")
        self.assertTrue((self.root / "goodbye").exists())

    def test_a_server_of_before_a_restart_is_off(self):
        self.run_it("start", "Bot")
        pid = self.pid_of("Bot")
        os.killpg(pid, signal.SIGKILL)
        with mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            record = servers.Record(self.root, "Bot")
            record.path.write_text(json.dumps({"boot": "another day", "pid": pid, "start": "x"}))
        self.assertEqual(self.run_it("status")["Bot"]["state"], "off")

    def test_a_pid_used_again_is_not_the_server(self):
        with mock.patch.dict(os.environ, {"SERVERS_STATE": str(self.state)}):
            servers.Record(self.root, "Bot").write(pid=os.getpid(), start="another time")
        self.assertEqual(self.run_it("status")["Bot"]["state"], "error")
        self.run_it("stop", "Bot")  # this test would not live to say so if the wrong process were stopped

    def test_the_list_is_found_from_a_folder_inside_and_never_in_the_home_folder(self):
        inside = self.root / "a" / "b"
        inside.mkdir(parents=True)
        self.assertEqual(list(self.run_it("status", folder=inside)), ["Web", "Bot"])
        with mock.patch.object(Path, "home", return_value=self.root):
            self.assertIsNone(servers.find_project(inside))
        self.assertEqual(self.run_it("status", folder=self.root.parent), {})

    def test_a_bad_list_is_said(self):
        for bad in ("{", '[{"name": "x"}]', '[{"name": "x", "command": "npm run dev"}]', '[{"name": "x", "command": []}]'):
            (self.root / ".claude" / "servers.json").write_text(bad)
            self.assertEqual(self.run_it("status"), 1)
            self.assertIn("servers.json", self.error)
        self.servers[1]["name"] = "Web"
        self.save()
        self.assertEqual(self.run_it("status"), 1)
        self.assertIn("same name", self.error)

    def test_a_name_that_is_not_listed(self):
        self.assertEqual(self.run_it("start", "Nope"), 1)

    def test_open_goes_to_the_port(self):
        with mock.patch.object(servers.webbrowser, "open") as browser, mock.patch("builtins.print"):
            servers.main([str(self.root), "open", "Web"])
            servers.main([str(self.root), "open", "Bot"])
        browser.assert_called_once_with(f"http://localhost:{self.port}")


def run_alone(name):
    return subprocess.run([sys.executable, "-m", "unittest", f"test_servers.Servers.{name}"], cwd=HERE, capture_output=True, text=True)


if __name__ == "__main__":
    names = unittest.TestLoader().getTestCaseNames(Servers)
    with ThreadPoolExecutor(6) as pool:
        failures = [done.stderr for done in pool.map(run_alone, names) if done.returncode != 0]
    print("\n".join(failures), f"{len(names) - len(failures)} of {len(names)} tests passed", sep="\n")
    sys.exit(1 if failures or not names else 0)
