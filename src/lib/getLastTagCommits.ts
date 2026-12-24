import getTags from './getTags.ts';
import getCommits from './getCommits.ts';

export default async function getLastTagCommits (): Promise<string[]> {
  const tags = await getTags();

  if (tags.length < 2) return [];

  return getCommits(tags[1], tags[0]);
}
