#!/usr/bin/env node

import { parseArgs } from 'node:util';
import { addTag, commit } from './commit.ts';
import { getCommits, getLastReleaseCommits, hasTag } from './history.ts';
import log, { logPlan } from './log.ts';
import { planRelease } from './plan.ts';
import { readPackageJson, writePackageJson } from './packageJson.ts';
import getSettings from './settings.ts';
import release, { finishRelease } from './release.ts';
import syncBranches, { assertDevelopmentBranch } from './sync.ts';

const usage = `Usage: cz-deploy <command>

  release [--chore=NAME] [--push] [--dry-run]   update version, build, commit, tag and synchronize branches

  version [--dry-run]                           update version in package.json
  commit [--chore=NAME] [--push]                commit staged changes and add the version tag
  sync [--push]                                 synchronize development and production branches
  tag                                           add the version tag
  commits [--last-release]                      print unreleased commits`;
const flag = { type: 'boolean', default: false } as const;
const currentTag = (): string => `v${readPackageJson().version}`;
const commands: Record<string, (args: string[]) => Promise<void>> = {
  async release (args) {
    const { values } = parseArgs({ args, options: { chore: { type: 'string' }, push: flag, 'dry-run': flag } });
    const settings = getSettings();

    await release(
      { ...settings, choreName: values.chore ?? settings.choreName },
      { push: values.push, dryRun: values['dry-run'] },
    );
  },

  async version (args) {
    const { values } = parseArgs({ args, options: { 'dry-run': flag } });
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
    const { values } = parseArgs({ args, options: { chore: { type: 'string' }, push: flag } });
    const settings = getSettings();
    const tag = currentTag();

    await assertDevelopmentBranch(settings);

    const message = await commit(tag, values.chore ?? settings.choreName);

    log(`Committed "${message}", added tag "${tag}".`);

    if (values.push) await finishRelease(settings, true, tag);
  },

  async sync (args) {
    const { values } = parseArgs({ args, options: { push: flag } });
    const tag = currentTag();

    await syncBranches(getSettings(), values.push, await hasTag(tag) ? tag : undefined);
  },

  async tag (args) {
    parseArgs({ args, options: {} });

    const tag = currentTag();

    await addTag(tag);
    log(`Added tag "${tag}".`);
  },

  async commits (args) {
    const { values } = parseArgs({ args, options: { 'last-release': flag } });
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
