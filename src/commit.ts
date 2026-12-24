import { assertNoTag } from './history.ts';
import git from './git.ts';

export async function addTag (tag: string): Promise<void> {
  await assertNoTag(tag);
  await git('tag', tag);
}

/** Commits staged changes as a release of the given version and tags the commit. */
export async function commit (tag: string, choreName: string): Promise<string> {
  const message = `chore(${choreName}): ${tag}`;
  const unstaged = await git('diff', '--name-only');

  if (unstaged) {
    throw new Error('Unstaged changes:\n' + unstaged);
  }

  await assertNoTag(tag);
  await git('commit', '-m', message);
  await addTag(tag);

  return message;
}
