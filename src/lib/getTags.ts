import git from './git.ts';

export default async function getTags (): Promise<string[]> {
  const tags = await git('tag', '--list', '--sort=creatordate');

  return tags ? tags.split('\n') : [];
}
