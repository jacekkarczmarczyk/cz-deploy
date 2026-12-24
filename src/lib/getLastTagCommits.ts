import getTags from './getTags.ts';
import getCommits from './getCommits.ts';

export default async function getLastTagCommits (): Promise<string[]> {
  const tags = await getTags();

  if (tags.length < 2) return [];

  return getCommits(tags[tags.length - 2], tags[tags.length - 1]);
}
