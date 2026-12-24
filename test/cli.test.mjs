import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.mjs';

test('--help prints usage', t => {
  const { status, stdout } = createRepo(t).run('--help');

  assert.equal(status, 0);
  assert.match(stdout, /Usage: cz-deploy/);
});

for (const args of [[], ['unknown'], ['toString']]) {
  test(`fails with usage when called with: ${args.join(' ') || 'nothing'}`, t => {
    const { status, stderr } = createRepo(t).run(...args);

    assert.equal(status, 1);
    assert.match(stderr, /Usage: cz-deploy/);
  });
}

test('fails on an unknown option before changing anything', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');

  const head = repo.git('rev-parse', 'master');
  const { status, stderr } = repo.run('sync', '--push-tags');

  assert.equal(status, 1);
  assert.match(stderr, /--push-tags/);
  assert.equal(repo.git('rev-parse', 'master'), head);
});
