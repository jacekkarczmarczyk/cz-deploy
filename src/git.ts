import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/** Runs git in the current directory and returns its output, throws on any non-zero exit code. */
export default async function git (...args: string[]): Promise<string> {
  try {
    const { stdout } = await execFileAsync('git', args, { maxBuffer: 64 * 1024 * 1024 });

    return stdout.trimEnd();
  } catch (error) {
    const { message, stderr = '', stdout = '' } = error as Error & { stderr?: string; stdout?: string };
    // merge conflicts and "nothing to commit" are reported on stdout
    const output = (stdout + stderr).trim();

    throw new Error(`git ${args[0]} failed: ${output || message}`, { cause: error });
  }
}
