import fs from 'node:fs';

export interface Settings {
  developmentBranch: string;
  productionBranch: string;
  choreName: string;
  /** shell command run by `release` between updating the version and committing */
  build?: string;
}

const configFile = '.czrc.json';
const defaults: Settings = {
  developmentBranch: 'dev',
  productionBranch: 'main',
  choreName: 'release',
};
const names = [...Object.keys(defaults), 'build'];

/** Reads settings from .czrc.json in the current directory. */
export default function getSettings (): Settings {
  if (!fs.existsSync(configFile)) return defaults;

  const loaded = JSON.parse(fs.readFileSync(configFile, 'utf-8')) as Record<string, unknown>;

  for (const [key, value] of Object.entries(loaded)) {
    if (!names.includes(key)) {
      throw new Error(`Unknown setting "${key}" in ${configFile}, available settings: ${names.join(', ')}`);
    }

    if (typeof value !== 'string' || !value) {
      throw new Error(`Setting "${key}" in ${configFile} must be a non-empty string`);
    }
  }

  return { ...defaults, ...loaded };
}
