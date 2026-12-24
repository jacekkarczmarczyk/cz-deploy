import git from './git.ts';

/** Returns version tags reachable from the current commit, the latest version first. */
export default async function getTags (): Promise<string[]> {
  const tags = await git('tag', '--list', 'v[0-9]*', '--merged', 'HEAD', '--sort=-version:refname');

  return tags ? tags.split('\n') : [];
}
