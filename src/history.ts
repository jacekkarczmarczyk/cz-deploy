import git from './git.ts';

const lines = (output: string): string[] => output ? output.split('\n') : [];

/** Returns version tags reachable from the current commit, the latest version first. */
async function getTags (): Promise<string[]> {
  return lines(await git('tag', '--list', 'v[0-9]*', '--merged', 'HEAD', '--sort=-version:refname'));
}

async function getSubjects (from: string | undefined, to: string): Promise<string[]> {
  return lines(await git('log', '--format=%s', from === undefined ? to : `${from}..${to}`));
}

/** Returns subjects of the commits since the last version tag. */
export async function getCommits (): Promise<string[]> {
  const tags = await getTags();

  return getSubjects(tags.at(0), 'HEAD');
}

/** Returns subjects of the commits included in the last version tag. */
export async function getLastReleaseCommits (): Promise<string[]> {
  const tags = await getTags();
  const last = tags.at(0);

  return last === undefined ? [] : getSubjects(tags.at(1), last);
}

export async function hasTag (tag: string): Promise<boolean> {
  return await git('tag', '--list', tag) !== '';
}

export async function assertNoTag (tag: string): Promise<void> {
  if (await hasTag(tag)) {
    throw new Error(`Tag "${tag}" already exists`);
  }
}
