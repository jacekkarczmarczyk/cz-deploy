import getCommits from './getCommits.ts';
import getNewVersion from './getNewVersion.ts';
import { readPackageJson, writePackageJson } from './packageJson.ts';

export interface VersionUpdate {
  previous: string;
  next: string;
  commits: string[];
}

export default async function updateVersion (
  productionBranch: string,
  developmentBranch: string,
  dryRun = false,
): Promise<VersionUpdate> {
  const commits = await getCommits(productionBranch, developmentBranch);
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
