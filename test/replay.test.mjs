import { test } from 'node:test';
import assert from 'node:assert/strict';
import {  rmSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { workspace } from '../src/workspace.mjs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { verifyEvents } from '../src/receipt.mjs';

test('the offline exercise interrupts a real child and verifies its restart', t => {
  const run = randomUUID();
  const out = workspace(run);
  t.after(() => rmSync(out,{recursive:true,force:true}));
  execFileSync(process.execPath,['scripts/pull-plug.mjs','--run',run,'--replay'],{timeout:30000});
  const events = readFileSync(join(out,'events.jsonl'),'utf8').trim().split('\n').map(s => JSON.parse(s));
  const proof = verifyEvents(events);
  assert.equal(proof.requests,3);
  assert.equal(proof.restored,true);
  const copy = structuredClone(events);
  copy.find(e=>e.kind==='restore').sha256='changed';
  assert.equal(verifyEvents(copy).restored,false);
});
