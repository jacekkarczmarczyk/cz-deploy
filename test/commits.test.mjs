import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.mjs';

test('prints commits between the last two tags', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.commit('chore(release): v1.0.1');
  repo.git('tag', 'v1.0.1');
  repo.commit('feat: unreleased');

  const { status, stdout } = repo.run('commits');

  assert.equal(status, 0);
  assert.deepEqual(stdout.trim().split('\n'), ['chore(release): v1.0.1', 'fix: a']);
});
