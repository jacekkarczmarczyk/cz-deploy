# cz-deploy

Bunch of opinionated tools for releasing packages workflow

## Installation

```bash
yarn add -D cz-deploy
```

## Usage
`cz-deploy` assumes that you have `main` and `dev` branch

- `yarn cz-deploy release [--chore=NAME] [--push] [--dry-run]` - all of the below at once: updates version, runs the `build` command, commits, adds a tag and synchronizes branches
- `yarn cz-deploy version [--dry-run]` - updates version in package.json. If there are commits starting with `breaking` or with `!` before the colon (ex. `feat!:`, `fix(api)!:`) it will release a new major version, if there are commits starting with `feat` it will release a new minor version, otherwise a new patch
- `yarn cz-deploy commit [--chore=NAME] [--push]` - commits staged changes with `chore(NAME): v${version}` message and adds `v${version}` tag. Calls `cz-deploy sync --push` if `push` arg is provided
- `yarn cz-deploy sync [--push [--tag=NAME]...]` - synchronizes `dev` and `main` branches, `push` arg pushes them with the `v${version}` tag. With `tag` arg (can be repeated) the given tags are pushed instead of `v${version}`, they have to exist already
- `yarn cz-deploy tag` - adds a `v${version}` tag (ex. `v1.0.5`, version taken from package.json file)
- `yarn cz-deploy commits [--last-release]` - prints the commits since the last tag (or the commits included in the last tag)

### Configuration

Optional `.czrc.json` file next to package.json, default values:

```json
{
  "developmentBranch": "dev",
  "productionBranch": "main",
  "choreName": "release"
}
```

`build` is a command that `cz-deploy release` runs after updating the version, files changed by it are included in the release commit

### API

Functions for custom release scripts. They work in the current directory and throw an error when something is wrong, all options are optional.

- `prepareRelease({ fetch })` - what `cz-deploy release` does first: checks that you're on `dev` branch and there are no uncommitted changes (including untracked files), then merges commits made directly on `main` (hotfixes) to `dev`. With `fetch` it fetches the remote branches before, use it when the release is going to be pushed
- `getCommits({ from, path })` - returns subjects of the unreleased commits
  - `from` - tag to start from, by default the last `v*` tag
  - `path` - only commits that touch this path
- `planRelease({ version, from, path })` - returns `{ previous, next, type, commits }`, throws when there are no commits to release
  - `version` - version to increment, by default the one from package.json. It can have build metadata, `next` never has it (`2.0.0+build.5` → `2.0.1`)
  - `from`, `path` - same as in `getCommits`
- `syncBranches({ push, tags })` - same as `cz-deploy sync`, `tags` is a list of existing tags to push instead of `v${version}` (an empty list pushes no tags). Branches and tags are pushed atomically
- `getLastReleaseCommits()` - returns subjects of the commits included in the last `v*` tag
- `getSettings()` - returns the configuration

### Example workflow - simple project

##### 1. Add the following script to your package.json

```json
{
  "scripts": {
    "release": "cz-deploy release --push"
  }
}
```

##### 2. Be sure you're on `dev` branch, commit all your changes, run `yarn release`


### Example workflow - advanced usage with testing/building stages and publishing to npm

##### 1. Add the following script to your package.json

```json
{
  "scripts": {
    "release": "cz-deploy release --chore=build+release --push && npm publish",
    "test": "YOUR_TEST_SCRIPT",
    "build": "YOUR_BUILD_SCRIPT"
  }
}
```

##### 2. Add `.czrc.json` file

```json
{
  "build": "yarn test && yarn build"
}
```

##### 3. Be sure you're on `dev` branch, commit all your changes, run `yarn release`


### Example workflow - repository with separately released packages

Every package has its own version and tags (ex. `parser-2.0.0`), storing the version, building and tagging is up to your script:

```js
import { execFileSync } from 'node:child_process';
import { planRelease, prepareRelease, syncBranches } from 'cz-deploy';

const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });
const version = '2.0.0'; // current version of the package, read it from wherever you keep it

await prepareRelease({ fetch: true });

const { next } = await planRelease({ version, from: `parser-${version}`, path: 'packages/parser' });
const tag = `parser-${next}`;

// update the version, run tests and build here

git('add', '--all');
git('commit', '-m', `chore(release): ${tag}`);
git('tag', tag);

await syncBranches({ push: true, tags: [tag] });
```

If the push fails, run `yarn cz-deploy sync --push --tag=parser-2.0.1` to finish.
