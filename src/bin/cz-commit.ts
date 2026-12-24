#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import commit from '../lib/commit.ts';
import getSettings from '../lib/getSettings.ts';
import mergeBranches from '../lib/syncBranches.ts';
import { readPackageJson } from '../lib/packageJson.ts';
import run from '../lib/run.ts';

await run(async () => {
  const { push, pushTags } = await yargs(hideBin(process.argv)).argv as { push?: boolean; pushTags?: boolean };
  const settings = await getSettings();
  const { commitMessage, tag } = await commit(readPackageJson().version, settings.choreName);

  if (push || pushTags) {
    await mergeBranches(settings.developmentBranch, settings.productionBranch, push, pushTags);
    console.log(`[cz-deploy] Synced${push ? ' and pushed ' : ' '}${settings.developmentBranch} (development) and ${settings.productionBranch} (production) branches`);
  }

  console.log(`[cz-deploy] Committed "${commitMessage}", added tag "${tag}".`);
});
