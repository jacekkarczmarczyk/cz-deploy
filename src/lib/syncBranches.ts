import git from './git.ts';

export default async function mergeBranches (
  developmentBranch: string,
  productionBranch: string,
  push = false,
  pushTags = false,
): Promise<void> {
  await git('checkout', productionBranch);
  await git('merge', '--no-edit', developmentBranch);

  if (push) await git('push');

  await git('checkout', developmentBranch);
  await git('merge', '--no-edit', productionBranch);

  if (push) await git('push');

  if (pushTags) await git('push', '--tags');
}
