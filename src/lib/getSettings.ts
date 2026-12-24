import { cosmiconfigSync } from 'cosmiconfig';

export interface Settings {
  developmentBranch: string;
  productionBranch: string;
  choreName: string;
}

const defaults: Settings = {
  developmentBranch: 'dev',
  productionBranch: 'main',
  choreName: 'release',
};

export default async function getSettings (): Promise<Settings> {
  const explorerSync = cosmiconfigSync('cz');
  const searchedFor = explorerSync.search();
  const loaded = (searchedFor?.config ?? {}) as Partial<Settings>;

  return Object.assign({}, defaults, loaded);
}
