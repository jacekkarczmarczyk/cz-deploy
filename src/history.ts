import git from './git.ts';

export interface CommitsOptions {
  /** tag to start from instead of the last version tag */
  from?: string;
  /** only commits that touch this path */
  path?: string;
}

const lines = (output: string): string[] => output ? output.split('\n') : [];

/** Returns version tags reachable from the current commit, the latest version first. */
async function getTags (): Promise<string[]> {
  return lines(await git('tag', '--list', 'v[0-9]*', '--merged', 'HEAD', '--sort=-version:refname'));
}

async function getSubjects (from: string | undefined, to: string, path?: string): Promise<string[]> {
  const range = from === undefined ? to : `${from}..${to}`;

  return lines(await git('log', '--format=%s', range, ...path === undefined ? [] : ['--', path]));
}

/** Returns subjects of the commits since the last version tag. */
export async function getCommits ({ from, path }: CommitsOptions = {}): Promise<string[]> {
  if (from !== undefined) {
    await assertTag(from);

    return getSubjects(from, 'HEAD', path);
  }

  const tags = await getTags();

  return getSubjects(tags.at(0), 'HEAD', path);
}

/** Returns subjects of the commits included in the last version tag. */
export async function getLastReleaseCommits (): Promise<string[]> {
  const tags = await getTags();
  const last = tags.at(0);

  return last === undefined ? [] : getSubjects(tags.at(1), last);
}

export async function hasTag (tag: string): Promise<boolean> {
  // --list takes a pattern, so the output has to be compared with the name
  return lines(await git('tag', '--list', tag)).includes(tag);
}

export async function assertTag (tag: string): Promise<void> {
  if (!await hasTag(tag)) {
    throw new Error(`Tag "${tag}" does not exist`);
  }
}

export async function assertNoTag (tag: string): Promise<void> {
  if (await hasTag(tag)) {
    throw new Error(`Tag "${tag}" already exists`);
  }
}
