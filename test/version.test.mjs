import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRepo } from './helpers.mjs';

test('bumps the version based on unreleased commits', t => {
  const repo = createRepo(t);

  repo.commit('fix: a');
  repo.commit('feat: Parser::parse');

  const { status, stdout } = repo.run('version');

  assert.equal(status, 0);
  assert.equal(repo.version(), '1.1.0');
  assert.match(stdout, /2 commit\(s\) since v1\.0\.0/);
  assert.match(stdout, /COMMIT feat: Parser::parse/);
});

test('keeps other package.json fields and the trailing newline', t => {
  const repo = createRepo(t);

  repo.write('package.json', '{"name":"x","version":"1.0.0","scripts":{"a":"b"}}');
  repo.commit('fix: a');
  repo.run('version');

  assert.equal(repo.read('package.json'), `${JSON.stringify({ name: 'x', version: '1.0.1', scripts: { a: 'b' } }, null, 2)}\n`);
});

test('--dry-run does not change package.json', t => {
  const repo = createRepo(t);

  repo.commit('feat: a');

  const { status, stdout } = repo.run('version', '--dry-run');

  assert.equal(status, 0);
  assert.equal(repo.version(), '1.0.0');
  assert.match(stdout, /v1\.1\.0/);
});

test('works in a fresh clone without a local master', { todo: 'commits are counted from the local master' }, t => {
  const repo = createRepo(t);

  repo.git('branch', '-D', 'master');
  repo.commit('fix: a');

  assert.equal(repo.run('version').status, 0);
  assert.equal(repo.version(), '1.0.1');
});

test('an outdated local master does not inflate the version', { todo: 'commits are counted from the local master' }, t => {
  const repo = createRepo(t);

  // 1.1.0 released on another computer: local master still points to 1.0.0
  repo.commit('feat: a');
  repo.setVersion('1.1.0');
  repo.git('commit', '-am', 'chore(release): v1.1.0');
  repo.git('tag', 'v1.1.0');
  repo.git('push', '--quiet', '--tags', 'origin', 'dev', 'dev:master');
  repo.commit('fix: b');
  repo.run('version');

  assert.equal(repo.version(), '1.1.1');
});
