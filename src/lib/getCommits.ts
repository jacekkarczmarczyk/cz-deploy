import git from './git.ts';

export default async function getCommits (from: string, to: string): Promise<string[]> {
  const log = await git('log', '--format=%s', `${from}..${to}`);

  return log ? log.split('\n') : [];
}
