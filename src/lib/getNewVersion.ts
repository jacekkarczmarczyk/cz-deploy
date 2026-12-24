import semver from 'semver';
import getReleaseType from './getReleaseType.ts';

export default function getNewVersion (currentVersion: string, commits: string[]): string {
  const releaseType = getReleaseType(commits);
  const newVersion = semver.inc(currentVersion, releaseType);

  if (newVersion === null) {
    throw new Error('Invalid version');
  }

  return newVersion;
}
