#!/usr/bin/env node

import { parseArgs } from 'node:util';
import { addTag, commit } from './commit.ts';
import { getCommits, getLastReleaseCommits, hasTag } from './history.ts';
import { readPackageJson, writePackageJson } from './packageJson.ts';
import getSettings from './settings.ts';
import syncBranches, { assertDevelopmentBranch } from './sync.ts';
import type { ReleasePlan } from './plan.ts';
import type { Settings } from './settings.ts';
import { planRelease } from './plan.ts';

const usage = `Usage: cz-deploy <command>

  version [--dry-run]              update version in package.json
  commit [--chore=NAME] [--push]   commit staged changes and add the version tag
  sync [--push]                    synchronize development and production branches
  tag                              add the version tag
  commits [--last-release]         print unreleased commits`;
const log = (message: string): void => { console.log(`[cz-deploy] ${message}`); };
const currentTag = (): string => `v${readPackageJson().version}`;

function logPlan ({ commits, previous }: ReleasePlan): void {
  log(`${commits.length} commit(s) since v${previous}:`);
  commits.forEach(subject => { log(`COMMIT ${subject}`); });
}

async function sync (settings: Settings, push: boolean, tag?: string): Promise<void> {
  await syncBranches(settings, push, tag);
  log(`Synced${push ? ' and pushed' : ''} ${settings.developmentBranch} (development) and ${settings.productionBranch} (production) branches`);
}

const commands: Record<string, (args: string[]) => Promise<void>> = {
  async version (args) {
    const { values } = parseArgs({ args, options: { 'dry-run': { type: 'boolean', default: false } } });
    const plan = await planRelease();

    logPlan(plan);

    if (values['dry-run']) {
      log(`Would update ./package.json to v${plan.next}.`);
    } else {
      writePackageJson({ ...readPackageJson(), version: plan.next });
      log(`Updated ./package.json to v${plan.next}.`);
    }
  },

  async commit (args) {
    const { values } = parseArgs({
      args,
      options: { chore: { type: 'string' }, push: { type: 'boolean', default: false } },
    });
    const settings = getSettings();
    const tag = currentTag();

    await assertDevelopmentBranch(settings);

    const message = await commit(tag, values.chore ?? settings.choreName);

    log(`Committed "${message}", added tag "${tag}".`);

    if (values.push) await sync(settings, true, tag);
  },

  async sync (args) {
    const { values } = parseArgs({ args, options: { push: { type: 'boolean', default: false } } });
    const tag = currentTag();

    await sync(getSettings(), values.push, await hasTag(tag) ? tag : undefined);
  },

  async tag (args) {
    parseArgs({ args, options: {} });

    const tag = currentTag();

    await addTag(tag);
    log(`Added tag "${tag}".`);
  },

  async commits (args) {
    const { values } = parseArgs({ args, options: { 'last-release': { type: 'boolean', default: false } } });
    const commits = values['last-release'] ? await getLastReleaseCommits() : await getCommits();

    if (commits.length) console.log(commits.join('\n'));
  },
};

async function main ([name, ...args]: string[]): Promise<void> {
  if (name === '--help' || name === '-h') {
    console.log(usage);
  } else if (Object.hasOwn(commands, name)) {
    await commands[name](args);
  } else {
    throw new Error(name ? `Unknown command "${name}"\n\n${usage}` : usage);
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error('[cz-deploy]', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
