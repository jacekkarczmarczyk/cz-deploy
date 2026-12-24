import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.mjs';

test('uses dev and main branches without a config file', t => {
  const repo = createRepo(t);

  repo.git('rm', '--quiet', '.czrc.json');
  repo.git('commit', '-m', 'chore: remove config');
  repo.git('branch', '-m', 'master', 'main');

  assert.equal(repo.run('sync').status, 0);
  assert.equal(repo.git('rev-parse', 'main'), repo.git('rev-parse', 'dev'));
});

test('fails on an unknown setting', t => {
  const repo = createRepo(t);

  repo.configure({ chore: 'build' });

  const { status, stderr } = repo.run('sync');

  assert.equal(status, 1);
  assert.match(stderr, /Unknown setting "chore".*choreName/);
});

test('fails on a setting that is not a string', t => {
  const repo = createRepo(t);

  repo.configure({ choreName: 1 });

  const { status, stderr } = repo.run('sync');

  assert.equal(status, 1);
  assert.match(stderr, /"choreName".*must be a non-empty string/);
});
