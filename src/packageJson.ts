import fs from 'node:fs';

export interface PackageJson {
  [key: string]: unknown;
  version: string;
}

export function readPackageJson (path = './package.json'): PackageJson {
  return JSON.parse(fs.readFileSync(path, 'utf-8')) as PackageJson;
}

export function currentTag (): string {
  return `v${readPackageJson().version}`;
}

export function writePackageJson (packageJson: PackageJson, path = './package.json'): void {
  fs.writeFileSync(path, JSON.stringify(packageJson, null, 2) + '\n');
}
