import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo, pushForeignCommitToMaster, rejectPushes } from './helpers.mjs';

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

test('--push pushes only the tag of the current version', t => {
  const repo = createRepo(t);

  repo.setVersion('1.0.1');
  repo.git('commit', '-am', 'chore(release): v1.0.1');
  repo.git('tag', 'v1.0.1');
  repo.git('tag', 'local-only');

  assert.equal(repo.run('sync', '--push').status, 0);
  assert.deepEqual(repo.remote('tag').split('\n'), ['v1.0.0', 'v1.0.1']);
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

test('--push includes commits pushed to master from another computer', t => {
  const repo = createRepo(t);
  const foreign = pushForeignCommitToMaster(repo);

  repo.commit('fix: a');

  assert.equal(repo.run('sync', '--push').status, 0);
  assert.equal(repo.git('merge-base', 'dev', foreign), foreign);
  assert.equal(repo.remote('rev-parse', 'master'), repo.git('rev-parse', 'dev'));
});

test('works in a fresh clone without a local master', t => {
  const repo = createRepo(t);

  repo.git('branch', '-D', 'master');
  repo.commit('fix: a');

  assert.equal(repo.run('sync', '--push').status, 0);
  assert.equal(repo.remote('rev-parse', 'master'), repo.git('rev-parse', 'dev'));
});

test('a rejected push changes nothing on the remote and can be repeated', t => {
  const repo = createRepo(t);
  const released = repo.remote('rev-parse', 'master');
  const acceptPushes = rejectPushes(repo, 'refs/heads/master');

  repo.commit('fix: a');

  assert.equal(repo.run('sync', '--push').status, 1);
  assert.equal(repo.branch(), 'dev');
  assert.equal(repo.remote('rev-parse', 'master'), released);
  assert.equal(repo.remote('rev-parse', 'dev'), released);

  acceptPushes();

  assert.equal(repo.run('sync', '--push').status, 0);
  assert.equal(repo.remote('rev-parse', 'master'), repo.git('rev-parse', 'dev'));
});

test('a merge conflict fails, aborts the merge and stays on dev', t => {
  const repo = createRepo(t);

  repo.commitFile('a.txt', 'dev', 'fix: a');
  repo.git('checkout', '--quiet', 'master');
  repo.commitFile('a.txt', 'master', 'fix: hotfix');
  repo.git('checkout', '--quiet', 'dev');

  const { status, stderr } = repo.run('sync');

  assert.equal(status, 1);
  assert.match(stderr, /CONFLICT.*a\.txt/);
  assert.equal(repo.git('status', '--porcelain'), '');
  assert.equal(repo.branch(), 'dev');
});

test('fails when dev is behind the remote', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.git('push', '--quiet', 'origin', 'dev');
  repo.git('reset', '--quiet', '--hard', 'HEAD~1');

  const { status, stderr } = repo.run('sync', '--push');

  assert.equal(status, 1);
  assert.match(stderr, /behind origin\/dev/);
});

test('fails on a branch other than dev', t => {
  const repo = createRepo(t);

  repo.git('checkout', '--quiet', 'master');

  assert.equal(repo.run('sync').status, 1);
});
