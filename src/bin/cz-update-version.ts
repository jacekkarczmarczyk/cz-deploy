#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import run from '../lib/run.ts';
import updateVersion from '../lib/updateVersion.ts';

await run(async () => {
  const { dryRun } = await yargs(hideBin(process.argv)).argv as { dryRun?: boolean };
  const { commits, next, previous } = await updateVersion(dryRun);

  console.log(`[cz-deploy] ${commits.length} commit(s) since v${previous}:`);
  commits.forEach(line => { console.log(`[cz-deploy] COMMIT ${line}`); });
  console.log(`[cz-deploy] ${dryRun ? 'Would update' : 'Updated'} ./package.json to v${next}.`);
});
