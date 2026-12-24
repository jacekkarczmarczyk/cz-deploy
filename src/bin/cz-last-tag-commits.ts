#!/usr/bin/env node

import getLastTagCommits from '../lib/getLastTagCommits.ts';
import run from '../lib/run.ts';

await run(async () => {
  const commits = await getLastTagCommits();

  console.log(commits.join('\n'));
});
