import { assertTag, hasTag } from './history.ts';
import type { Settings } from './settings.ts';
import { currentTag } from './packageJson.ts';
import getSettings from './settings.ts';
import git from './git.ts';
import log from './log.ts';

export interface SyncOptions {
  /** fetch before and push after synchronizing */
  push?: boolean;
  /** existing tags to push with the branches instead of the tag of the version from package.json */
  tags?: string[];
}

export async function assertDevelopmentBranch ({ developmentBranch }: Settings): Promise<void> {
  const branch = await git('branch', '--show-current');

  if (branch !== developmentBranch) {
    throw new Error(`Current branch is "${branch}", switch to "${developmentBranch}" first`);
  }
}

/** Tells whether `ref` has commits that are missing on `branch`. */
async function isAhead (ref: string, branch: string): Promise<boolean> {
  return await git('rev-list', '--count', `${branch}..${ref}`) !== '0';
}

/** Merges commits made directly on the production branch (hotfixes), local or remote, to the development branch. */
export async function mergeProduction (settings: Settings, fetch = false): Promise<void> {
  const { developmentBranch, productionBranch } = settings;

  await assertDevelopmentBranch(settings);

  if (fetch) await git('fetch', 'origin');

  const remoteDevelopment = `refs/remotes/origin/${developmentBranch}`;
  const production = [`refs/heads/${productionBranch}`, `refs/remotes/origin/${productionBranch}`];
  const refs = (await git('for-each-ref', '--format=%(refname)', remoteDevelopment, ...production)).split('\n');

  if (refs.includes(remoteDevelopment) && await isAhead(remoteDevelopment, developmentBranch)) {
    throw new Error(`"${developmentBranch}" is behind origin/${developmentBranch}, pull the changes first`);
  }

  for (const ref of production) {
    if (!refs.includes(ref) || !await isAhead(ref, developmentBranch)) continue;

    try {
      await git('merge', '--no-edit', ref);
    } catch (error) {
      // fails when the merge has not even started, e.g. because of local changes
      await git('merge', '--abort').catch(() => undefined);

      throw error;
    }
  }
}

async function getDefaultTags (): Promise<string[]> {
  const tag = currentTag();

  return await hasTag(tag) ? [tag] : [];
}

/**
 * Moves the production branch to the development branch without checking it out,
 * so a failure at any point leaves the repository on the development branch and the command can be repeated.
 */
export default async function syncBranches ({ push = false, tags }: SyncOptions = {}, settings = getSettings()): Promise<void> {
  const { developmentBranch, productionBranch } = settings;

  if (tags?.length && !push) {
    throw new Error('Tags are only used when pushing, add the "push" option');
  }

  for (const tag of tags ?? []) await assertTag(tag);

  const pushedTags = tags ?? await getDefaultTags();

  await mergeProduction(settings, push);
  await git('branch', '--force', productionBranch, developmentBranch);

  if (push) {
    await git('push', '--atomic', 'origin', developmentBranch, productionBranch, ...pushedTags.map(tag => `refs/tags/${tag}`));
  }

  log(`Synced${push ? ' and pushed' : ''} ${developmentBranch} (development) and ${productionBranch} (production) branches`);
}
