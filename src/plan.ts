import semver from 'semver';
import { getCommits } from './history.ts';
import { readPackageJson } from './packageJson.ts';

export type ReleaseType = 'major' | 'minor' | 'patch';

export interface ReleasePlan {
  previous: string;
  next: string;
  type: ReleaseType;
  commits: string[];
}

export function getReleaseType (commits: string[]): ReleaseType {
  if (commits.some(commit => /^(breaking\b|\w+(\([^)]*\))?!:)/.test(commit))) return 'major';

  if (commits.some(commit => /^feat\b/.test(commit))) return 'minor';

  return 'patch';
}

export function createPlan (previous: string, commits: string[]): ReleasePlan {
  if (!commits.length) {
    throw new Error(`No commits since v${previous}, nothing to release`);
  }

  const type = getReleaseType(commits);
  const next = semver.inc(previous, type);

  if (next === null) {
    throw new Error(`Invalid version "${previous}" in package.json`);
  }

  return { previous, next, type, commits };
}

/** Plans the next release based on package.json and the commits since the last version tag. */
export async function planRelease (): Promise<ReleasePlan> {
  return createPlan(readPackageJson().version, await getCommits());
}
