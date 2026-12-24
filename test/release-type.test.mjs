import assert from 'node:assert/strict';
import { test } from 'node:test';
import getNewVersion from '../src/lib/getNewVersion.ts';
import getReleaseType from '../src/lib/getReleaseType.ts';

const releaseTypes = [
  { commits: ['fix: a', 'chore: b'], expected: 'patch' },
  { commits: ['fix: a', 'feat: b'], expected: 'minor' },
  { commits: ['feat(api): a'], expected: 'minor' },
  { commits: ['feat: a', 'fix!: b'], expected: 'major' },
  { commits: ['refactor!: a'], expected: 'major' },
  { commits: ['fix: feat in the subject'], expected: 'patch' },
];

for (const { commits, expected } of releaseTypes) {
  test(`${commits.join(', ')} → ${expected}`, () => {
    assert.equal(getReleaseType(commits), expected);
  });
}

for (const commit of ['feat(api)!: a', 'fix(api)!: a', 'perf!: a', 'breaking: a']) {
  test(`${commit} → major`, { todo: 'only feat|fix|chore|refactor without a scope are recognized' }, () => {
    assert.equal(getReleaseType([commit]), 'major');
  });
}

test('resets lower version parts', () => {
  assert.equal(getNewVersion('1.2.3', ['fix: a']), '1.2.4');
  assert.equal(getNewVersion('1.2.3', ['feat: a']), '1.3.0');
  assert.equal(getNewVersion('1.2.3', ['feat!: a']), '2.0.0');
});

test('throws on an invalid current version', () => {
  assert.throws(() => getNewVersion('abc', ['fix: a']), /Invalid version/);
});
