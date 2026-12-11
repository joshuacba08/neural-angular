import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import { createServer } from 'node:net';

const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

export interface NeuralServerProcessOptions {
  /** Shell command. When absent, `node <entry>` runs without a shell. */
  command?: string;
  entry?: string;
  cwd: string;
  env: Record<string, string | undefined>;
}

export interface NeuralServerOutput {
  readonly stdout: Buffer;
  readonly stderr: Buffer;
}

/** A server started for verification. Always call {@link stop}. */
export class NeuralServerProcess {
  private readonly child: ChildProcess;
  private readonly chunks = { stdout: [] as Buffer[], stderr: [] as Buffer[] };
  private size = 0;
  private exitCode: number | null | undefined;
  private readonly exited: Promise<void>;

  constructor(options: NeuralServerProcessOptions) {
    const posix = process.platform !== 'win32';
    this.child = options.command
      ? spawn(options.command, {
          cwd: options.cwd,
          env: options.env as NodeJS.ProcessEnv,
          shell: true,
          detached: posix,
          windowsHide: true,
        })
      : spawn(process.execPath, [options.entry ?? 'server.mjs'], {
          cwd: options.cwd,
          env: options.env as NodeJS.ProcessEnv,
          detached: posix,
          windowsHide: true,
        });
    for (const stream of ['stdout', 'stderr'] as const) {
      this.child[stream]?.on('data', (chunk: Buffer) => {
        if (this.size >= MAX_OUTPUT_BYTES) return;
        this.size += chunk.length;
        this.chunks[stream].push(chunk);
      });
    }
    this.exited = new Promise((resolve) => {
      this.child.once('exit', (code) => {
        this.exitCode = code;
        resolve();
      });
      this.child.once('error', () => {
        this.exitCode = -1;
        resolve();
      });
    });
  }

  get hasExited(): boolean {
    return this.exitCode !== undefined;
  }

  output(): NeuralServerOutput {
    return {
      stdout: Buffer.concat(this.chunks.stdout),
      stderr: Buffer.concat(this.chunks.stderr),
    };
  }

  /**
   * Resolves `ready` once the server answers any HTTP request, `exited` if
   * the process ends first, or `timeout`.
   */
  async waitUntilReady(
    url: string,
    timeoutMs: number,
  ): Promise<'ready' | 'exited' | 'timeout'> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (this.hasExited) return 'exited';
      try {
        const response = await fetch(url, {
          redirect: 'manual',
          signal: AbortSignal.timeout(2000),
        });
        await response.body?.cancel();
        return 'ready';
      } catch {
        await Promise.race([
          new Promise((resolve) => setTimeout(resolve, 150)),
          this.exited,
        ]);
      }
    }
    return this.hasExited ? 'exited' : 'timeout';
  }

  /** Stops the server and every process it started. */
  async stop(): Promise<void> {
    if (!this.hasExited && this.child.pid !== undefined) {
      if (process.platform === 'win32') {
        spawnSync('taskkill', ['/pid', String(this.child.pid), '/T', '/F'], {
          windowsHide: true,
        });
      } else {
        try {
          process.kill(-this.child.pid, 'SIGTERM');
        } catch {
          this.child.kill('SIGTERM');
        }
      }
    }
    await Promise.race([
      this.exited,
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    if (!this.hasExited && process.platform !== 'win32') {
      try {
        process.kill(-this.child.pid!, 'SIGKILL');
      } catch {
        this.child.kill('SIGKILL');
      }
    }
  }
}

/** Runs a shell command to completion and returns its exit code and output. */
export function runNeuralCommand(
  command: string,
  cwd: string,
  env: Record<string, string | undefined>,
): Promise<{ code: number | null; output: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, {
      cwd,
      env: env as NodeJS.ProcessEnv,
      shell: true,
      windowsHide: true,
    });
    const chunks: Buffer[] = [];
    child.stdout?.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.stderr?.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.once('error', () =>
      resolve({ code: -1, output: Buffer.concat(chunks).toString() }),
    );
    child.once('close', (code) =>
      resolve({ code, output: Buffer.concat(chunks).toString() }),
    );
  });
}

/** A TCP port that was free a moment ago. */
export function findFreeNeuralPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}
