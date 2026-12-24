import getCommits from './getCommits.ts';
import getNewVersion from './getNewVersion.ts';
import getTags from './getTags.ts';
import { readPackageJson, writePackageJson } from './packageJson.ts';

export interface VersionUpdate {
  previous: string;
  next: string;
  commits: string[];
}

export default async function updateVersion (dryRun = false): Promise<VersionUpdate> {
  const [lastTag] = await getTags() as [string?];
  const commits = await getCommits(lastTag, 'HEAD');

  if (!commits.length) {
    throw new Error(`No commits since ${lastTag}, nothing to release`);
  }

  const packageJson = readPackageJson();
  const previous = packageJson.version;
  const next = getNewVersion(previous, commits);

  if (!dryRun) {
    writePackageJson({ ...packageJson, version: next });
  }

  return {
    previous,
    next,
    commits,
  };
}
