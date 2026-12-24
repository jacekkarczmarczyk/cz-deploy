import { simpleGit } from 'simple-git';
import addTag from './addTag.ts';

const git = simpleGit('.');

export default async function commit (version: string, chore: string): Promise<{ commitMessage: string; tag: string }> {
  const tag = `v${version}`;
  const commitMessage = `chore(${chore}): ${tag}`;
  const indexCheck = await git.raw(['ls-files', '-m']);

  if (indexCheck) {
    throw new Error('Uncommited changes:\n' + indexCheck);
  }

  await git.commit(commitMessage);
  await addTag(version);

  return { commitMessage, tag };
}
