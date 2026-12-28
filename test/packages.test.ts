import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { createRepo, pushForeignCommitToMaster, rejectPushes } from './helpers.ts';
import type { TestContext } from 'node:test';
import type { Repo } from './helpers.ts';

const client = { version: '2.0.0+build.5', from: 'client-2.0.0+build.5', path: 'packages/client' };
const parser = { version: '3.1.0', from: 'parser-3.1.0', path: 'packages/parser' };
const clientFile = 'packages/client/a.txt';
const clientFeature = 'feat: client feature';
const parserFix = 'fix: parser bug';
const newTag = 'parser-3.1.1';

/** Repository with two packages released separately, later commits: a feature in client and a fix in parser. */
function createRepoWithPackages (t: TestContext): Repo {
  const repo = createRepo(t);
  const root = repo.git('rev-parse', '--show-toplevel');

  for (const name of ['client', 'parser']) fs.mkdirSync(path.join(root, 'packages', name), { recursive: true });

  repo.commitFile(clientFile, '1', 'feat!: client');
  repo.git('tag', client.from);
  repo.commitFile('packages/parser/a.txt', '1', 'feat!: parser');
  repo.git('tag', parser.from);
  repo.commitFile(clientFile, '2', clientFeature);
  repo.commitFile('packages/parser/a.txt', '2', parserFix);

  return repo;
}

function getResult (repo: Repo, name: string, options?: Record<string, unknown>): unknown {
  const { status, stderr, stdout } = repo.call(name, options);

  assert.equal(status, 0, stderr);

  return JSON.parse(stdout.trimEnd().split('\n').at(-1) ?? '');
}

function assertFails (repo: Repo, name: string, options: Record<string, unknown>, message: RegExp): void {
  const { status, stderr } = repo.call(name, options);

  assert.equal(status, 1);
  assert.match(stderr, message);
}

/** Adds a commit and the given tags, returns a function that checks that neither local nor remote branches have moved. */
function createTags (repo: Repo, ...tags: string[]): () => void {
  repo.commit('chore(release): packages');
  tags.forEach(tag => repo.git('tag', tag));

  const refs = (): string[] => [repo.git('show-ref'), repo.remote('show-ref')];
  const before = refs();

  return () => { assert.deepEqual(refs(), before); };
}

test('plans every package based on its own tag and path', t => {
  const repo = createRepoWithPackages(t);

  assert.deepEqual(getResult(repo, 'planRelease', client), {
    previous: '2.0.0+build.5',
    next: '2.1.0',
    type: 'minor',
    commits: [clientFeature],
  });
  assert.deepEqual(getResult(repo, 'planRelease', parser), {
    previous: '3.1.0',
    next: '3.1.1',
    type: 'patch',
    commits: [parserFix],
  });
});

test('drops build metadata also from a patch version', t => {
  const repo = createRepoWithPackages(t);

  repo.git('tag', '--force', client.from);
  repo.commitFile(clientFile, '3', 'fix: client bug');

  assert.equal((getResult(repo, 'planRelease', client) as { next: string }).next, '2.0.1');
});

test('getCommits accepts a tag and a path separately', t => {
  const repo = createRepoWithPackages(t);

  assert.deepEqual(getResult(repo, 'getCommits', { from: parser.from }), [parserFix, clientFeature]);
  assert.deepEqual(getResult(repo, 'getCommits', { path: parser.path }), [parserFix, 'feat!: parser']);
});

test('without options uses package.json and the last version tag', t => {
  const repo = createRepoWithPackages(t);

  assert.equal((getResult(repo, 'getCommits') as string[]).length, 4);
  assert.equal((getResult(repo, 'planRelease') as { next: string }).next, '2.0.0');
});

test('errors describe the given options', t => {
  const repo = createRepoWithPackages(t);
  const docs = 'packages/docs';

  assertFails(repo, 'planRelease', { ...parser, path: docs }, /No commits since parser-3\.1\.0 in packages\/docs, nothing to release/);
  assertFails(repo, 'planRelease', { path: docs }, /No commits since v1\.0\.0 in packages\/docs, nothing to release/);
  assertFails(repo, 'planRelease', { version: '3.1.0', path: docs }, /No unreleased commits in packages\/docs, nothing to release/);
  assertFails(repo, 'planRelease', { ...parser, version: 'abc' }, /Invalid version "abc"$/m);
  assertFails(repo, 'planRelease', { ...parser, from: 'parser-9.9.9' }, /Tag "parser-9\.9\.9" does not exist/);
});

test('sync --tag pushes only the given tags with the branches', t => {
  const repo = createRepoWithPackages(t);

  createTags(repo, 'client-2.1.0+build.5', newTag, 'local-only');

  assert.equal(repo.run('sync', '--push', '--tag=client-2.1.0+build.5', `--tag=${newTag}`).status, 0);

  const head = repo.git('rev-parse', 'dev');

  assert.equal(repo.remote('rev-parse', 'dev'), head);
  assert.equal(repo.remote('rev-parse', 'master'), head);
  assert.deepEqual(repo.remote('tag').split('\n'), ['client-2.1.0+build.5', newTag, 'v1.0.0']);
});

test('given tags replace the tag of the version from package.json', t => {
  const repo = createRepo(t);

  repo.setVersion('1.0.1');
  repo.git('commit', '-am', 'chore(release): v1.0.1');
  createTags(repo, 'v1.0.1', newTag);

  assert.equal(repo.call('syncBranches', { push: true, tags: [newTag] }).status, 0);
  assert.deepEqual(repo.remote('tag').split('\n'), [newTag, 'v1.0.0']);
});

for (const ref of ['refs/heads/master', `refs/tags/${newTag}`]) {
  test(`branches and the given tag are pushed atomically, rejected ${ref}`, t => {
    const repo = createRepoWithPackages(t);

    createTags(repo, newTag);

    const before = repo.remote('show-ref');

    rejectPushes(repo, ref);

    assert.equal(repo.run('sync', '--push', `--tag=${newTag}`).status, 1);
    assert.equal(repo.remote('show-ref'), before);
  });
}

for (const tag of ['parser-9.9.9', 'parser-*', '']) {
  test(`sync fails before changing anything when a tag does not exist: "${tag}"`, t => {
    const repo = createRepoWithPackages(t);

    pushForeignCommitToMaster(repo);

    const assertUnchanged = createTags(repo, newTag);
    const { status, stderr } = repo.run('sync', '--push', `--tag=${newTag}`, `--tag=${tag}`);

    assert.equal(status, 1);
    assert.ok(stderr.includes(`Tag "${tag}" does not exist`));
    assertUnchanged();
  });
}

test('sync --tag without --push fails before changing anything', t => {
  const repo = createRepoWithPackages(t);
  const assertUnchanged = createTags(repo, newTag);
  const { status, stderr } = repo.run('sync', `--tag=${newTag}`);

  assert.equal(status, 1);
  assert.match(stderr, /add the "push" option/);
  assertUnchanged();
});

test('prepareRelease fails when there is an untracked file', t => {
  const repo = createRepoWithPackages(t);

  pushForeignCommitToMaster(repo);
  repo.write('new.txt', 'x');

  const head = repo.git('rev-parse', 'HEAD');

  assertFails(repo, 'prepareRelease', { fetch: true }, /Uncommitted changes:\s+\?\? new\.txt/);
  assert.equal(repo.git('rev-parse', 'HEAD'), head);
});

test('prepareRelease fails on a branch other than dev', t => {
  const repo = createRepo(t);

  repo.git('checkout', '--quiet', 'master');

  assertFails(repo, 'prepareRelease', {}, /switch to "dev" first/);
});

test('prepareRelease merges a local hotfix, which is then planned for its package', t => {
  const repo = createRepoWithPackages(t);

  assert.equal(repo.run('sync').status, 0);

  repo.git('checkout', '--quiet', 'master');
  repo.commitFile('packages/parser/hotfix.txt', 'x', 'fix: parser hotfix');
  repo.git('checkout', '--quiet', 'dev');

  assert.equal(repo.call('prepareRelease').status, 0);
  assert.equal(repo.branch(), 'dev');
  assert.equal(repo.read('packages/parser/hotfix.txt'), 'x');
  assert.deepEqual(getResult(repo, 'getCommits', parser), ['fix: parser hotfix', parserFix]);
  assert.deepEqual(getResult(repo, 'getCommits', client), [clientFeature]);
});

test('prepareRelease fetches a hotfix from the remote only with fetch', t => {
  const repo = createRepoWithPackages(t);
  const foreign = pushForeignCommitToMaster(repo);
  const head = repo.git('rev-parse', 'HEAD');

  // git updates the remote-tracking branch after the push made by the helper
  repo.git('update-ref', '-d', 'refs/remotes/origin/master');

  assert.equal(repo.call('prepareRelease').status, 0);
  assert.equal(repo.git('rev-parse', 'HEAD'), head);
  assert.equal(repo.call('prepareRelease', { fetch: true }).status, 0);
  assert.equal(repo.git('merge-base', 'dev', foreign), foreign);
});
