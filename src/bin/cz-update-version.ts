#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import getSettings from '../lib/getSettings.ts';
import run from '../lib/run.ts';
import updateVersion from '../lib/updateVersion.ts';

await run(async () => {
  const { dryRun } = await yargs(hideBin(process.argv)).argv as { dryRun?: boolean };
  const settings = await getSettings();
  const { commits, next, previous } = await updateVersion(settings.productionBranch, settings.developmentBranch, dryRun);

  console.log(`[cz-deploy] ${commits.length} commit(s) since v${previous}:`);
  commits.forEach(line => { console.log(`[cz-deploy] COMMIT ${line}`); });
  console.log(`[cz-deploy] Updated ./package.json to v${next}.`);
});
