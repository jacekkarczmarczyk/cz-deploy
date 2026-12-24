import git from './git.ts';

/** Returns subjects of the commits after `from` (or all commits when it is not set) up to `to`. */
export default async function getCommits (from: string | undefined, to: string): Promise<string[]> {
  const log = await git('log', '--format=%s', from === undefined ? to : `${from}..${to}`);

  return log ? log.split('\n') : [];
}
