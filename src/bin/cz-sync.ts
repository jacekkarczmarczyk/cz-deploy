#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { hasTag } from '../lib/addTag.ts';
import getSettings from '../lib/getSettings.ts';
import { readPackageJson } from '../lib/packageJson.ts';
import run from '../lib/run.ts';
import syncBranches from '../lib/syncBranches.ts';

await run(async () => {
  const { push } = await yargs(hideBin(process.argv)).argv as { push?: boolean };
  const settings = await getSettings();
  const tag = `v${readPackageJson().version}`;

  await syncBranches(settings, push, await hasTag(tag) ? tag : undefined);
  console.log(`[cz-deploy] Synced${push ? ' and pushed ' : ' '}${settings.developmentBranch} (development) and ${settings.productionBranch} (production) branches`);
});
