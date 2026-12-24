#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import commit from '../lib/commit.ts';
import getSettings from '../lib/getSettings.ts';
import syncBranches, { assertDevelopmentBranch } from '../lib/syncBranches.ts';
import { readPackageJson } from '../lib/packageJson.ts';
import run from '../lib/run.ts';

await run(async () => {
  const { chore, push } = await yargs(hideBin(process.argv)).argv as { chore?: string; push?: boolean };
  const settings = await getSettings();

  await assertDevelopmentBranch(settings);

  const { commitMessage, tag } = await commit(readPackageJson().version, chore ?? settings.choreName);

  console.log(`[cz-deploy] Committed "${commitMessage}", added tag "${tag}".`);

  if (push) {
    await syncBranches(settings, push, tag);
    console.log(`[cz-deploy] Synced and pushed ${settings.developmentBranch} (development) and ${settings.productionBranch} (production) branches`);
  }
});
