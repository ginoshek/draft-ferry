import test from 'node:test';
import assert from 'node:assert/strict';
import { decide } from '../src/delivery.mjs';
import { assessGate } from '../src/gate.mjs';

const facts = {
  analysis: {
    revision: 'a'.repeat(40),
    branch: 'main',
    project: 'test',
    key: 'run1'
  },
  projectStatus: {
    status: 'OK',
    conditions: [{ metricKey: 'bugs', status: 'OK' }]
  }
};

const group = {
  id: 'case',
  verdict: { decision: 'review' },
  planned: 5,
  completed: 5,
  omitted: 0
};

test('assessGate pass true', () => {
  const gate = assessGate(facts, 'a'.repeat(40));
  assert.strictEqual(gate.pass, true);
});

test('decide propose action', () => {
  const gate = assessGate(facts, 'a'.repeat(40));
  const result = decide(gate, [group]);
  assert.strictEqual(result[0].action, 'propose');
});

test('stale hash blocks proposal', () => {
  const factsStale = {
    ...facts,
    analysis: { ...facts.analysis, revision: 'old-hash' }
  };
  const gate = assessGate(factsStale, 'a'.repeat(40));
  const result = decide(gate, [group]);
  assert.strictEqual(result[0].action, 'withheld');
});

test('missing evidence blocks proposal', () => {
  const factsMissing = {
    ...facts,
    projectStatus: undefined
  };
  const gate = assessGate(factsMissing, 'a'.repeat(40));
  const result = decide(gate, [group]);
  assert.strictEqual(result[0].action, 'withheld');
});

test('pending sample blocks proposal', () => {
  const gate = assessGate(facts, 'a'.repeat(40));
  const waiting = { ...group, completed: 4 };
  const held = { ...group, verdict: { decision: 'hold' } };
  const sample = { ...group, verdict: { decision: 'sample' } };
  for (const item of [waiting, held, sample, { ...group, omitted: 1 }]) {
    assert.equal(decide(gate, [item])[0].action, 'withheld');
  }
});

test('red gate blocks proposal', () => {
  const factsRed = {
    ...facts,
    projectStatus: { ...facts.projectStatus, status: 'red' }
  };
  const gate = assessGate(factsRed, 'a'.repeat(40));
  const result = decide(gate, [group]);
  assert.strictEqual(result[0].action, 'withheld');
});

test('condition error blocks proposal', () => {
  const factsError = {
    ...facts,
    projectStatus: {
      ...facts.projectStatus,
      conditions: [{ metricKey: 'bugs', status: 'fail' }]
    }
  };
  const gate = assessGate(factsError, 'a'.repeat(40));
  const result = decide(gate, [group]);
  assert.strictEqual(result[0].action, 'withheld');
});
