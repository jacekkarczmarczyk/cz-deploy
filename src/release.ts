import { spawnSync } from 'node:child_process';
import type { Settings } from './settings.ts';
import { assertNoTag } from './history.ts';
import { commit } from './commit.ts';
import getSettings from './settings.ts';
import git from './git.ts';
import log, { logPlan } from './log.ts';
import { planRelease } from './plan.ts';
import { readPackageJson, writePackageJson } from './packageJson.ts';
import syncBranches, { assertDevelopmentBranch, mergeProduction } from './sync.ts';

export interface PrepareOptions {
  /** fetch the remote branches first, use it when the release is going to be pushed */
  fetch?: boolean;
}

export interface ReleaseOptions {
  dryRun: boolean;
  push: boolean;
}

function runBuild (command: string): void {
  log(`Running "${command}"`);

  const { status } = spawnSync(command, { shell: true, stdio: 'inherit' });

  if (status !== 0) {
    throw new Error(`"${command}" failed, nothing has been committed`);
  }
}

async function assertCleanRepository (): Promise<void> {
  const changes = await git('status', '--porcelain');

  if (changes) {
    throw new Error('Uncommitted changes:\n' + changes);
  }
}

/**
 * Checks that the development branch is checked out and there are no uncommitted changes (including untracked files)
 * and merges the production branch, so that hotfixes are tested and released too.
 */
export async function prepareRelease ({ fetch = false }: PrepareOptions = {}, settings = getSettings()): Promise<void> {
  await assertDevelopmentBranch(settings);
  await assertCleanRepository();
  await mergeProduction(settings, fetch);
}

/** Synchronizes branches after the release commit has been created. */
export async function finishRelease (settings: Settings, push: boolean, tag: string): Promise<void> {
  try {
    await syncBranches({ push, tags: push ? [tag] : [] }, settings);
  } catch (error) {
    const { message } = error as Error;

    throw new Error(`${message}\n\n${tag} is already committed and tagged, run "cz-deploy sync${push ? ' --push' : ''}" to finish`, { cause: error });
  }
}

export default async function release (settings: Settings, { dryRun, push }: ReleaseOptions): Promise<void> {
  if (dryRun) {
    await assertDevelopmentBranch(settings);
  } else {
    await prepareRelease({ fetch: push }, settings);
  }

  const plan = await planRelease();
  const tag = `v${plan.next}`;

  await assertNoTag(tag);
  logPlan(plan);

  if (dryRun) {
    log(`Would release ${tag}.`);

    return;
  }

  const packageJson = readPackageJson();

  writePackageJson({ ...packageJson, version: plan.next });

  try {
    if (settings.build !== undefined) runBuild(settings.build);
  } catch (error) {
    await git('checkout', '--', 'package.json');

    throw error;
  }

  await git('add', '--all');

  const message = await commit(tag, settings.choreName);

  log(`Committed "${message}", added tag "${tag}".`);
  await finishRelease(settings, push, tag);
}
