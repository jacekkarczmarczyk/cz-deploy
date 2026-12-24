import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.ts';
import type { TestContext } from 'node:test';
import type { Repo } from './helpers.ts';

function createRepoWithStagedVersion (t: TestContext): Repo {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.setVersion('1.0.1');
  repo.git('add', '.');

  return repo;
}

const lastSubject = (repo: Repo): string => repo.git('log', '-1', '--format=%s');

test('creates a tagged release commit', t => {
  const repo = createRepoWithStagedVersion(t);

  assert.equal(repo.run('commit').status, 0);
  assert.equal(lastSubject(repo), 'chore(release): v1.0.1');
  assert.equal(repo.git('tag', '--points-at', 'HEAD'), 'v1.0.1');
  assert.equal(repo.git('status', '--porcelain'), '');
});

test('uses choreName from the config', t => {
  const repo = createRepoWithStagedVersion(t);

  repo.configure({ choreName: 'build' });
  repo.git('add', '.');
  repo.run('commit');

  assert.equal(lastSubject(repo), 'chore(build): v1.0.1');
});

test('fails when there are unstaged changes', t => {
  const repo = createRepoWithStagedVersion(t);
  const head = repo.git('rev-parse', 'HEAD');

  repo.setVersion('9.9.9');

  const { status, stderr } = repo.run('commit');

  assert.equal(status, 1);
  assert.match(stderr, /package\.json/);
  assert.equal(repo.git('rev-parse', 'HEAD'), head);
});

test('fails without a commit when the tag already exists', t => {
  const repo = createRepoWithStagedVersion(t);
  const head = repo.git('rev-parse', 'HEAD');

  repo.git('tag', 'v1.0.1');

  const { status, stderr } = repo.run('commit');

  assert.equal(status, 1);
  assert.match(stderr, /already exists/);
  assert.equal(repo.git('rev-parse', 'HEAD'), head);
});

test('--push pushes both branches and the tag', t => {
  const repo = createRepoWithStagedVersion(t);
  const { status } = repo.run('commit', '--push');
  const head = repo.git('rev-parse', 'dev');

  assert.equal(status, 0);
  assert.equal(repo.remote('rev-parse', 'master'), head);
  assert.equal(repo.remote('rev-parse', 'dev'), head);
  assert.equal(repo.remote('rev-parse', 'v1.0.1'), head);
});

test('tag: tags the current commit with the package.json version', t => {
  const repo = createRepo(t);

  repo.setVersion('1.2.3');
  repo.git('commit', '-am', 'chore: version');

  assert.equal(repo.run('tag').status, 0);
  assert.equal(repo.git('tag', '--points-at', 'HEAD'), 'v1.2.3');
});

test('tag: fails when the tag already exists', t => {
  const { status, stderr } = createRepo(t).run('tag');

  assert.equal(status, 1);
  assert.match(stderr, /already exists/);
});

test('--chore overrides the chore name', t => {
  const repo = createRepoWithStagedVersion(t);

  repo.run('commit', '--chore=build+release');

  assert.equal(lastSubject(repo), 'chore(build+release): v1.0.1');
});

test('fails without a tag when nothing is staged', t => {
  const repo = createRepo(t);

  repo.git('tag', '-d', 'v1.0.0');

  assert.equal(repo.run('commit').status, 1);
  assert.equal(repo.git('tag'), '');
});

test('fails on a branch other than dev', t => {
  const repo = createRepoWithStagedVersion(t);

  repo.git('checkout', '--quiet', '-b', 'feature');

  assert.equal(repo.run('commit').status, 1);
  assert.equal(repo.git('tag'), 'v1.0.0');
});
