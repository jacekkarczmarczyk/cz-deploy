import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.ts';
import type { TestContext } from 'node:test';
import type { Repo } from './helpers.ts';

function createRepoWithTwoReleases (t: TestContext): Repo {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.commit('chore(release): v1.0.1');
  repo.git('tag', 'v1.0.1');

  return repo;
}

test('prints unreleased commits', t => {
  const repo = createRepoWithTwoReleases(t);

  repo.commit('feat: b');
  repo.commit('fix: c');

  const { status, stdout } = repo.run('commits');

  assert.equal(status, 0);
  assert.deepEqual(stdout.trim().split('\n'), ['fix: c', 'feat: b']);
});

test('--last-release prints commits between the last two tags', t => {
  const repo = createRepoWithTwoReleases(t);

  repo.commit('feat: unreleased');

  const { status, stdout } = repo.run('commits', '--last-release');

  assert.equal(status, 0);
  assert.deepEqual(stdout.trim().split('\n'), ['chore(release): v1.0.1', 'fix: a']);
});
