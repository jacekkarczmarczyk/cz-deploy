#!/usr/bin/env node

import addTag from '../lib/addTag.ts';
import { readPackageJson } from '../lib/packageJson.ts';
import run from '../lib/run.ts';

await run(async () => {
  const tag = await addTag(readPackageJson().version);

  console.log(`[cz-deploy] Added tag "${tag}".`);
});
