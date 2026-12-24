import { simpleGit } from 'simple-git';

const git = simpleGit('.');

export default async function mergeBranches (
  developmentBranch: string,
  productionBranch: string,
  push = false,
  pushTags = false,
): Promise<void> {
  await git.raw(['checkout', productionBranch]);
  await git.raw(['merge', developmentBranch]);

  if (push) await git.raw(['push']);

  await git.raw(['checkout', developmentBranch]);
  await git.raw(['merge', productionBranch]);

  if (push) await git.raw(['push']);

  if (pushTags) await git.raw(['push', '--tags']);
}
