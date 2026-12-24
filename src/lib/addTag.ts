import { simpleGit } from 'simple-git';

const git = simpleGit('.');

export default async function addTag (version: string): Promise<string> {
  const tag = `v${version}`;

  await git.addTag(tag);

  return tag;
}
