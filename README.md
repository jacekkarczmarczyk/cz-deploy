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
- `yarn cz-deploy sync [--push]` - synchronizes `dev` and `main` branches, `push` arg pushes them with the `v${version}` tag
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


