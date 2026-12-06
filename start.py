"""Start the local CampusVoice API and Vite with supervised shutdown."""
import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV = BACKEND / ".venv"
PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
API = "http://127.0.0.1:8000"
UI = "http://127.0.0.1:5173"


def run(*args, cwd, capture=False):
    executable = str(args[0])
    if os.name == "nt" and Path(executable).suffix.lower() in (".cmd", ".bat"):
        args = (os.environ.get("COMSPEC", "cmd.exe"), "/d", "/c", *args)
    return subprocess.run(args, cwd=cwd, text=True, check=True, capture_output=capture)


def backend_ready():
    result = run(PYTHON, "-c",
                 "import sys; print('.'.join(map(str, sys.version_info[:2])))",
                 cwd=BACKEND, capture=True)
    if result.stdout.strip() != "3.12":
        raise RuntimeError("backend/.venv uses a different Python version. Move it aside and rerun with Python 3.12.")
    check_pins = (
        "import importlib.metadata as m, pathlib, sys; "
        "pins = [line.split('==') for line in pathlib.Path('requirements.txt').read_text().splitlines() "
        "if '==' in line and not line.startswith('#')]; "
        "installed = {d.metadata['Name'].lower().replace('_', '-'): d.version for d in m.distributions()}; "
        "sys.exit(any(installed.get(name.split('[')[0].lower()) != version for name, version in pins))"
    )
    if subprocess.run([PYTHON, "-c", check_pins], cwd=BACKEND).returncode:
        run(PYTHON, "-m", "pip", "install", "-r", "requirements.txt", cwd=BACKEND)
    run(PYTHON, "-m", "pip", "check", cwd=BACKEND)


def frontend_ready(node):
    manifest = json.loads((FRONTEND / "package.json").read_text(encoding="utf-8"))
    lock = json.loads((FRONTEND / "package-lock.json").read_text(encoding="utf-8"))["packages"]

    def matches(name):
        relative = f"node_modules/{name}"
        path = FRONTEND / relative / "package.json"
        return path.is_file() and json.loads(path.read_text(encoding="utf-8"))["version"] == lock[relative]["version"]

    if not all(matches(name) for name in manifest["dependencies"] | manifest["devDependencies"]):
        npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
        if not npm:
            raise RuntimeError("Install npm bundled with Node.js, then run npm ci in frontend.")
        run(npm, "ci", cwd=FRONTEND)


def ensure_port_open(port):
    with socket.socket() as probe:
        if hasattr(socket, "SO_EXCLUSIVEADDRUSE"):
            probe.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        try:
            probe.bind(("127.0.0.1", port))
        except OSError as error:
            raise RuntimeError(f"Port {port} is unavailable. Stop the server using it or check local permissions.") from error


def wait_for_ready(process, url, name):
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError(f"{name} stopped during startup with exit code {process.returncode}.")
        try:
            with urlopen(url, timeout=1) as response:
                if response.status == 200:
                    return
        except (URLError, TimeoutError):
            time.sleep(0.2)
    raise RuntimeError(f"{name} did not become ready at {url}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo", action="store_true", help="Seed synthetic accounts and complaints on an empty database.")
    args = parser.parse_args()
    if sys.version_info[:2] != (3, 12):
        parser.exit(1, "Python 3.12 is required. See docs/10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md.\n")
    processes = []
    try:
        node = shutil.which("node")
        if not node:
            raise RuntimeError("Install Node.js 22 LTS (22.12+) or Node.js 24 LTS and add it to PATH.")
        version = run(node, "--version", cwd=FRONTEND, capture=True).stdout.strip().lstrip("v").split(".")
        if (int(version[0]), int(version[1])) < (22, 12):
            raise RuntimeError("Node.js 22.12 or newer is required by this launcher.")
        ensure_port_open(8000)
        ensure_port_open(5173)

        print("Checking CampusVoice dependencies…", flush=True)
        if not PYTHON.is_file():
            run(sys.executable, "-m", "venv", VENV, cwd=BACKEND)
        backend_ready()
        frontend_ready(node)
        if args.demo:
            run(PYTHON, "-m", "app.seed", "--demo", cwd=BACKEND)

        api = subprocess.Popen([PYTHON, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
                                "--port", "8000", "--no-access-log"], cwd=BACKEND)
        processes.append(api)
        wait_for_ready(api, API + "/api/health", "FastAPI")
        ui = subprocess.Popen([node, "node_modules/vite/bin/vite.js", "--host", "127.0.0.1",
                               "--port", "5173", "--strictPort"], cwd=FRONTEND)
        processes.append(ui)
        wait_for_ready(ui, UI, "Vite")

        print(f"CampusVoice  {UI}\nFastAPI      {API}/docs\nPress Ctrl+C to stop both servers.", flush=True)
        while all(process.poll() is None for process in processes):
            time.sleep(0.25)
        raise RuntimeError("A server stopped. Check the FastAPI or Vite output above.")
    except KeyboardInterrupt:
        return 0
    except (RuntimeError, OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"CampusVoice startup failed. {error}", file=sys.stderr)
        return 1
    finally:
        for process in reversed(processes):
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


if __name__ == "__main__":
    sys.exit(main())
