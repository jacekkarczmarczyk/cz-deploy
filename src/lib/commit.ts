import addTag, { assertNoTag } from './addTag.ts';
import git from './git.ts';

export default async function commit (version: string, chore: string): Promise<{ commitMessage: string; tag: string }> {
  const tag = `v${version}`;
  const commitMessage = `chore(${chore}): ${tag}`;
  const unstaged = await git('diff', '--name-only');

  if (unstaged) {
    throw new Error('Unstaged changes:\n' + unstaged);
  }

  await assertNoTag(tag);
  await git('commit', '-m', commitMessage);
  await addTag(version);

  return { commitMessage, tag };
}
