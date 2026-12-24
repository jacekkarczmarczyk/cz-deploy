import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const bin = name => path.join(import.meta.dirname, '..', 'src', 'bin', `${name}.ts`);
const commands = {
  version: bin('cz-update-version'),
  commit: bin('cz-commit'),
  sync: bin('cz-sync'),
  tag: bin('cz-add-tag'),
  commits: bin('cz-last-tag-commits'),
};

/**
 * Temporary repository with a local "origin", `master` (production) and `dev` (checked out) branches
 * and version 1.0.0 already released.
 */
export function createRepo (t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cz-deploy-'));
  const origin = path.join(root, 'origin.git');
  const cwd = path.join(root, 'work');
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf-8', stdio: 'pipe' }).trim();
  const file = name => path.join(cwd, name);
  const repo = {
    cwd,
    git,
    remote: (...args) => git('-C', origin, ...args),
    branch: () => git('branch', '--show-current'),
    write: (name, content) => fs.writeFileSync(file(name), content),
    read: name => fs.readFileSync(file(name), 'utf-8'),
    configure: config => repo.write('.czrc.json', JSON.stringify({
      developmentBranch: 'dev',
      productionBranch: 'master',
      ...config,
    })),
    version: () => JSON.parse(repo.read('package.json')).version,
    setVersion: version => repo.write('package.json', JSON.stringify({ name: 'fixture', version }, null, 2) + '\n'),
    commit: message => git('commit', '--allow-empty', '-m', message),
    commitFile: (name, content, message) => {
      repo.write(name, content);
      git('add', name);
      git('commit', '-m', message);
    },
    run: (command, ...args) => {
      const { status, stderr, stdout } = spawnSync(process.execPath, [commands[command], ...args], {
        cwd,
        encoding: 'utf-8',
      });

      return { status, stderr, stdout };
    },
  };

  t.after(() => fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

  execFileSync('git', ['init', '--quiet', '--bare', '-b', 'master', origin]);
  execFileSync('git', ['init', '--quiet', '-b', 'master', cwd]);

  const config = {
    'user.name': 'Test',
    'user.email': 'test@example.invalid',
    'commit.gpgsign': 'false',
    'tag.gpgsign': 'false',
    'core.autocrlf': 'false',
    'core.hooksPath': path.join(root, 'no-hooks'),
    'push.default': 'simple',
  };

  Object.entries(config).forEach(([key, value]) => git('config', key, value));

  repo.setVersion('1.0.0');
  repo.configure();
  git('add', '.');
  git('commit', '-m', 'chore: init');
  git('tag', 'v1.0.0');
  git('remote', 'add', 'origin', origin);
  git('push', '--quiet', '--tags', '-u', 'origin', 'master');
  git('checkout', '--quiet', '-b', 'dev');
  git('push', '--quiet', '-u', 'origin', 'dev');

  return repo;
}

/** Pushes a commit to origin/master that the local repository does not have. */
export function pushForeignCommitToMaster (repo) {
  const tree = repo.git('rev-parse', 'master^{tree}');
  const commit = repo.git('commit-tree', tree, '-p', 'master', '-m', 'fix: from another computer');

  repo.git('push', '--quiet', repo.git('remote', 'get-url', 'origin'), `${commit}:refs/heads/master`);

  return commit;
}

/** Makes origin reject updates of the given ref, returns a function that restores the default behavior. */
export function rejectPushes (repo, ref) {
  const hooks = path.join(repo.git('remote', 'get-url', 'origin'), 'hooks');
  const hook = path.join(hooks, 'update');

  fs.mkdirSync(hooks, { recursive: true });
  fs.writeFileSync(hook, `#!/bin/sh\n[ "$1" != "${ref}" ]\n`, { mode: 0o755 });

  return () => { fs.rmSync(hook); };
}
