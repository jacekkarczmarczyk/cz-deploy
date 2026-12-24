import git from './git.ts';

export default async function addTag (version: string): Promise<string> {
  const tag = `v${version}`;

  await git('tag', tag);

  return tag;
}
