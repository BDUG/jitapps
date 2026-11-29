"""Docker sandboxing and isolated task execution tool for CodingAgent."""
from __future__ import annotations

import re
import os
import signal
import threading
import uuid
import shutil
import subprocess
import time
from pathlib import Path

_IMAGE_RE = re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9._:/@-]{0,199}$')


def validate_image(image: str) -> str:
    if not isinstance(image, str) or not _IMAGE_RE.match(image.strip()):
        raise ValueError('Invalid Docker image reference')
    return image.strip()


def build_docker_args(
    workspace: str | Path,
    command: list[str] | tuple[str, ...],
    *,
    image: str = 'python:3.12-slim',
    read_only: bool = False,
    allow_network: bool = False,
    memory: str = '512m',
    cpus: str = '1.0',
    pids_limit: int = 128,
    workdir: str = '/workspace',
    env: dict[str, str] | None = None,
) -> list[str]:
    if not isinstance(command, (list, tuple)) or not command or any(not isinstance(c, str) or not c for c in command):
        raise ValueError('command must be a non-empty list of strings')
    if type(read_only) is not bool or type(allow_network) is not bool:raise ValueError('Sandbox policy flags must be boolean')
    if not isinstance(memory,str) or not re.fullmatch(r'[1-9][0-9]*[kKmMgG]?',memory):raise ValueError('Invalid memory limit')
    if not isinstance(cpus,str) or not re.fullmatch(r'(?:[1-9][0-9]*(?:\.[0-9]+)?|0\.[0-9]*[1-9][0-9]*)',cpus):raise ValueError('Invalid CPU limit')
    if type(pids_limit) is not int or not 1<=pids_limit<=4096:raise ValueError('Invalid process limit')
    if workdir!='/workspace':raise ValueError('Sandbox workdir must be /workspace')
    img = validate_image(image)
    ws = str(Path(workspace).resolve())
    mount_mode = 'ro' if read_only else 'rw'
    argv = [
        'docker', 'run', '--rm', '--pull=never', '--read-only',
        '--user='+str(os.getuid() if hasattr(os,'getuid') and os.getuid()!=0 else 65534)+':'+str(os.getgid() if hasattr(os,'getgid') and os.getgid()!=0 else 65534),
        '--tmpfs=/tmp:rw,nosuid,nodev,size=64m',
        '--cap-drop=ALL',
        '--security-opt=no-new-privileges',
        f'--memory={memory}',
        f'--cpus={cpus}',
        f'--pids-limit={int(pids_limit)}',
        f'--network={"bridge" if allow_network else "none"}',
        '-v', f'{ws}:{workdir}:{mount_mode}',
        '-w', workdir,
    ]
    if env:
        for k, v in sorted(env.items()):
            if re.match(r'^[A-Za-z_][A-Za-z0-9_]*$', str(k)):
                argv.extend(['-e', f'{k}={v}'])
    argv.append(img)
    argv.extend(command)
    return argv


class DockerSandbox:
    """Executes bounded tasks inside an isolated Docker container."""

    def __init__(self, workspace, *, default_image='python:3.12-slim', runner=None, allowed_images=None, allow_network=False, require_digest=False, output_limit=1048576):
        self.workspace = Path(workspace).resolve()
        self.default_image = validate_image(default_image)
        if type(allow_network) is not bool or type(require_digest) is not bool:raise ValueError('Host sandbox policies must be boolean')
        if type(output_limit) is not int or not 1024<=output_limit<=8388608:raise ValueError('Output limit must be 1024..8388608 bytes')
        self.allowed_images = frozenset(validate_image(x) for x in (allowed_images if allowed_images is not None else [self.default_image]))
        self.allow_network = allow_network
        self.require_digest = require_digest
        self.output_limit = output_limit
        self._runner = runner

    def available(self) -> bool:
        return self._runner is not None or shutil.which('docker') is not None

    def run_task(
        self,
        command,
        *,
        image: str | None = None,
        read_only: bool = False,
        allow_network: bool = False,
        memory: str = '512m',
        cpus: str = '1.0',
        pids_limit: int = 128,
        timeout: int = 60,
        env: dict[str, str] | None = None,
        cancel_event=None,
    ) -> dict:
        if cancel_event is not None and cancel_event.is_set():return {'ok':False,'exitCode':None,'cancelled':True}
        selected_image = validate_image(image or self.default_image)
        if selected_image not in self.allowed_images:raise PermissionError('Image is not approved by the host')
        if self.require_digest and not re.search(r'@sha256:[0-9a-f]{64}$',selected_image):raise PermissionError('Host requires a digest-pinned image')
        if type(allow_network) is not bool or (allow_network and not self.allow_network):raise PermissionError('Network access is not approved by the host')
        if type(timeout) is not int or not 1 <= timeout <= 600:
            raise ValueError('timeout must be 1–600 seconds')
        if isinstance(command, str):
            cmd_list = ['sh', '-lc', command]
        else:
            cmd_list = list(command or ())
        argv = build_docker_args(
            self.workspace,
            cmd_list,
            image=image or self.default_image,
            read_only=read_only,
            allow_network=allow_network,
            memory=memory,
            cpus=cpus,
            pids_limit=pids_limit,
            env=env,
        )
        started = time.monotonic()
        if self._runner is not None:
            res = self._runner(argv, timeout=timeout)
            return {
                'ok': res.get('exitCode', 1) == 0,
                'exitCode': res.get('exitCode', 1),
                'stdout': str(res.get('stdout', ''))[:32000],
                'stderr': str(res.get('stderr', ''))[:16000],
                'durationMs': round((time.monotonic() - started) * 1000, 2),
                'image': image or self.default_image,
                'network': 'bridge' if allow_network else 'none',
                'readOnly': bool(read_only),
                'argv': argv,
            }
        if not shutil.which('docker'):
            raise FileNotFoundError('docker executable not found on PATH')
        name = 'suite-agent-'+uuid.uuid4().hex
        argv[2:2] = ['--name', name]
        try:
            result = _run_bounded(argv, timeout=timeout, output_limit=self.output_limit, cancel_event=cancel_event)
            return {**result, 'durationMs': round((time.monotonic()-started)*1000, 2),
                    'containerName': name, 'image': selected_image, 'network': 'bridge' if allow_network else 'none', 'readOnly': read_only}
        finally:
            # Killing the Docker client alone does not stop its daemon-owned task.
            try:
                subprocess.run(['docker','rm','--force',name], stdout=subprocess.DEVNULL,
                               stderr=subprocess.DEVNULL, timeout=10, check=False)
            except (OSError, subprocess.TimeoutExpired):
                pass


def _run_bounded(argv, *, timeout, output_limit, cancel_event=None):
    """Drain both pipes concurrently while retaining at most output_limit bytes."""
    process = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                               start_new_session=os.name=='posix')
    buffers = {'stdout': bytearray(), 'stderr': bytearray()}
    lock, exceeded = threading.Lock(), threading.Event()
    count = 0
    def read(name, stream):
        nonlocal count
        try:
            while True:
                chunk = stream.read(4096)
                if not chunk:break
                with lock:
                    remaining = max(0, output_limit-count)
                    buffers[name].extend(chunk[:remaining])
                    count += min(len(chunk),remaining)
                    if len(chunk)>remaining:exceeded.set()
        finally:
            stream.close()
    readers = [threading.Thread(target=read,args=(name,getattr(process,name)),daemon=True) for name in buffers]
    for reader in readers:reader.start()
    deadline = time.monotonic()+timeout
    timed_out = False
    cancelled = False
    try:
        while process.poll() is None:
            if exceeded.is_set() or time.monotonic()>=deadline or (cancel_event is not None and cancel_event.is_set()):
                cancelled = cancel_event is not None and cancel_event.is_set()
                timed_out = not exceeded.is_set() and not cancelled
                break
            try:process.wait(timeout=min(0.05,max(0.001,deadline-time.monotonic())))
            except subprocess.TimeoutExpired:pass
    finally:
        if process.poll() is None:
            if os.name=='posix':
                try:os.killpg(process.pid,signal.SIGKILL)
                except ProcessLookupError:pass
            else:process.kill()
        process.wait()
        for reader in readers:reader.join(timeout=2)
    limited = exceeded.is_set()
    return {'ok':process.returncode==0 and not timed_out and not limited and not cancelled,
            'exitCode':process.returncode,'timedOut':timed_out,'outputLimited':limited,'cancelled':cancelled,
            'stdout':buffers['stdout'].decode('utf-8','replace')[:32000],
            'stderr':buffers['stderr'].decode('utf-8','replace')[:16000]}


def docker_sandbox_tool(workspace, *, default_image='python:3.12-slim', runner=None):
    """Return a Portable SDK v1 tool definition + handler for ``docker_run_task``."""
    sandbox = DockerSandbox(workspace, default_image=default_image, runner=runner)
    definition = {
        'name': 'docker_run_task',
        'version': 1,
        'description': 'Execute a bounded task inside an isolated Docker sandbox container.',
        'permission': 'commands',
        'parameters': {
            'type': 'object',
            'required': ['command'],
            'properties': {
                'command': {'type': 'string', 'description': 'Command string or shell task to run inside the container.'},
                'image': {'type': 'string', 'description': 'Docker image (default python:3.12-slim).'},
                'readOnly': {'type': 'boolean', 'description': 'Mount workspace read-only (default false).'},
                'allowNetwork': {'type': 'boolean', 'description': 'Allow container network access (default false).'},
                'timeout': {'type': 'integer', 'description': 'Timeout in seconds (1-600, default 60).'},
            },
        },
    }

    def execute(args):
        return sandbox.run_task(
            args['command'],
            image=args.get('image'),
            read_only=args.get('readOnly', False),
            allow_network=args.get('allowNetwork', False),
            timeout=args.get('timeout', 60),
        )

    return {'definition': definition, 'execute': execute, 'sandbox': sandbox}
