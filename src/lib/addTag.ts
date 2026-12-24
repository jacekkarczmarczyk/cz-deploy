import git from './git.ts';

export async function hasTag (tag: string): Promise<boolean> {
  return await git('tag', '--list', tag) !== '';
}

export async function assertNoTag (tag: string): Promise<void> {
  if (await hasTag(tag)) {
    throw new Error(`Tag "${tag}" already exists`);
  }
}

export default async function addTag (version: string): Promise<string> {
  const tag = `v${version}`;

  await assertNoTag(tag);
  await git('tag', tag);

  return tag;
}
