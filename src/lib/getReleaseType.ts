export type ReleaseType = 'major' | 'minor' | 'patch';

export default function getReleaseType (commits: string[]): ReleaseType {
  if (commits.some(commit => /^(breaking\b|\w+(\([^)]*\))?!:)/.test(commit))) return 'major';

  if (commits.some(commit => /^feat\b/.test(commit))) return 'minor';

  return 'patch';
}
