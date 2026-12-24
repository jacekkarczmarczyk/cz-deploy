import addTag from './addTag.ts';
import git from './git.ts';

export default async function commit (version: string, chore: string): Promise<{ commitMessage: string; tag: string }> {
  const tag = `v${version}`;
  const commitMessage = `chore(${chore}): ${tag}`;
  const indexCheck = await git('ls-files', '-m');

  if (indexCheck) {
    throw new Error('Uncommited changes:\n' + indexCheck);
  }

  await git('commit', '-m', commitMessage);
  await addTag(version);

  return { commitMessage, tag };
}
