import semver from 'semver';
import type { CommitsOptions } from './history.ts';
import { getCommits } from './history.ts';
import { readPackageJson } from './packageJson.ts';

export type ReleaseType = 'major' | 'minor' | 'patch';

export interface PlanOptions extends CommitsOptions {
  /** version to increment instead of the one from package.json, its build metadata is dropped */
  version?: string;
}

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

function describeNoCommits (previous: string, { from, path, version }: PlanOptions): string {
  const location = path === undefined ? '' : ` in ${path}`;

  if (from !== undefined) return `No commits since ${from}${location}`;

  // the given version says nothing about the tag the commits are counted from
  return version === undefined ? `No commits since v${previous}${location}` : `No unreleased commits${location}`;
}

export function createPlan (previous: string, commits: string[], options: PlanOptions = {}): ReleasePlan {
  if (!commits.length) {
    throw new Error(`${describeNoCommits(previous, options)}, nothing to release`);
  }

  const type = getReleaseType(commits);
  const next = semver.inc(previous, type);

  if (next === null) {
    throw new Error(`Invalid version "${previous}"${options.version === undefined ? ' in package.json' : ''}`);
  }

  return { previous, next, type, commits };
}

/** Plans the next release, by default based on package.json and the commits since the last version tag. */
export async function planRelease (options: PlanOptions = {}): Promise<ReleasePlan> {
  return createPlan(options.version ?? readPackageJson().version, await getCommits(options), options);
}
