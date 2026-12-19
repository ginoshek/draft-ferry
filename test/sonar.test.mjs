import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCloud } from '../src/sonar.mjs';

const revision = 'a'.repeat(40);

const table = {
  'project_analyses/search': {
    analyses: [{ key: 'run1', revision }]
  },
  'project_branches/list': {
    branches: [{ name: 'main', isMain: true, commit: { sha: revision } }]
  },
  'issues/search': {
    issues: [],
    total: 0
  },
  'qualitygates/project_status': {
    projectStatus: {
      status: 'OK',
      conditions: [{ metricKey: 'coverage', status: 'OK' }]
    }
  }
};

const read = async path => {
  const result = table[path];
  if (result === undefined) {
    throw new Error(`Read error: path '${path}' not found`);
  }
  return result;
};

test('checkCloud: clean project passes', async () => {
  const source = { clean: true, revision };
  const { gate } = await checkCloud('demo', source, read);
  assert.strictEqual(gate.pass, true);
});

test('checkCloud: dirty checkout, changed revision, project absent, read errors fail closed', async () => {
  const clean = { clean: true, revision };
  const stale = { clean: true, revision: 'b'.repeat(40) };
  const offline = async () => { throw new Error('offline'); };
  for (const args of [['demo',{ ...clean, clean: false },read],['demo',stale,read],
    [null,clean,read],['demo',clean,offline]]) {
    const { gate } = await checkCloud(...args);
    assert.equal(gate.pass,false);
  }
});
