import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo, pushForeignCommitToMaster } from './helpers.mjs';

test('merges branches only locally by default and stays on dev', t => {
  const repo = createRepo(t);
  const released = repo.git('rev-parse', 'master');

  repo.commit('fix: a');

  assert.equal(repo.run('sync').status, 0);
  assert.equal(repo.git('rev-parse', 'master'), repo.git('rev-parse', 'dev'));
  assert.equal(repo.remote('rev-parse', 'master'), released);
  assert.equal(repo.branch(), 'dev');
});

test('--push pushes both branches', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');

  assert.equal(repo.run('sync', '--push').status, 0);

  const head = repo.git('rev-parse', 'dev');

  assert.equal(repo.remote('rev-parse', 'master'), head);
  assert.equal(repo.remote('rev-parse', 'dev'), head);
});

test('a hotfix made on master ends up on dev', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.git('checkout', '--quiet', 'master');
  repo.commitFile('hotfix.txt', 'x', 'fix: hotfix');
  repo.git('checkout', '--quiet', 'dev');

  assert.equal(repo.run('sync', '--push').status, 0);
  assert.equal(repo.read('hotfix.txt'), 'x');
  assert.equal(repo.remote('rev-parse', 'master'), repo.remote('rev-parse', 'dev'));
});

test('a rejected push does not leave the repository on master', { todo: 'stays on master' }, t => {
  const repo = createRepo(t);

  pushForeignCommitToMaster(repo);
  repo.commit('fix: a');
  repo.run('sync', '--push');

  assert.equal(repo.branch(), 'dev');
});

test('a merge conflict fails, aborts the merge and stays on dev', { todo: 'stays on master in the middle of the merge' }, t => {
  const repo = createRepo(t);

  repo.commitFile('a.txt', 'dev', 'fix: a');
  repo.git('checkout', '--quiet', 'master');
  repo.commitFile('a.txt', 'master', 'fix: hotfix');
  repo.git('checkout', '--quiet', 'dev');

  assert.equal(repo.run('sync').status, 1);
  assert.equal(repo.git('status', '--porcelain'), '');
  assert.equal(repo.branch(), 'dev');
});
