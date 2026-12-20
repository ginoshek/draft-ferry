import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { digest, writeAtomic } from '../src/files.mjs';
import { plan } from '../src/corpus.mjs';
import { readSchema,examplesFor } from '../src/fixtures.mjs';
import { baseline,priority } from '../src/matrix.mjs';
import { options } from '../src/edits.mjs';
import { adviser,trial } from '../src/adviser.mjs';
import { requestRepair } from '../src/dispatch.mjs';
import { aggregate } from '../src/report.mjs';

function tmp(t) {
  const root = mkdtempSync(join(tmpdir(),'ferry-src-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  return root;
}

test('read a small corpus, preserving gaps and omitting references to other files', t => {
  const root = tmp(t);
  const schemas = join(root,'src','schemas','json');
  const v = { $schema:'http://json-schema.org/draft-07/schema#',type:'number' };
  writeAtomic(join(schemas,'price.json'),v);
  writeAtomic(join(schemas,'remote.json'),{ ...v,$ref:'extra.json' });
  writeAtomic(join(schemas,'empty.json'),v);
  writeAtomic(join(schemas,'other.json'),{});
  writeAtomic(join(schemas,'non-schema.txt'),v);
  const accepted = join(root,'src','test','price');
  mkdirSync(accepted,{recursive:true});
  writeFileSync(join(accepted,'1.json'),'{');
  writeFileSync(join(accepted,'2.json'),'x'.repeat(120001));
  writeAtomic(join(accepted,'3.json'),0);
  writeAtomic(join(root,'src','negative_test','price','4.json'),'zero');
  const groups = plan({store:root});
  assert.equal(groups.length,1);
  assert.deepEqual(groups[0].rows.map(j=>j.index),[2,3]);
  assert.equal(groups[0].omitted.length,2);
  assert.throws(()=>readSchema(root,'../other'));
  assert.throws(()=>examplesFor(root,'../other'));
  assert.equal(priority(baseline(groups[0])),5);
});

test('filter optional cases while keeping original suite indices and labels', t => {
  const suite = tmp(t);
  const sample = { schema:true, tests:[{data:false,valid:true}] };
  const tests = [
    { ...sample,tags:['optional'] },{ ...sample,compatibility:'2020' },
    { ...sample,schema:{ $ref:'other.json' } },{ ...sample,externalSchemas:{ alias:{} } },
    sample
  ];
  writeAtomic(join(suite,'validation','tests','test.json'),{tests});
  const list = plan({suite});
  assert.equal(list.length,1);
  assert.equal(list[0].id,'conformance/test.json#4');
  assert.equal(list[0].rows[0].expected,true);
});

test('a scoped repair is recompiled, tested and cached as evidence only', t => {
  const root = tmp(t);
  const sample = join(root,'case.json');
  const schema = { properties:{ foo:{ $ref:'#/definitions/list', maxItems:1 } },definitions:{ list:{ type:'array' } } };
  const ex = { index:0,name:'extra',value:{foo:[1,2]},expected:true };
  writeAtomic(sample,{schema,examples:[ex]});
  const group = plan({sample})[0];
  const matrix = baseline(group);
  assert.equal(priority(matrix),0);
  const remove = options(matrix.report.candidate,matrix.flags);
  assert.deepEqual(remove,['/properties/foo/maxItems']);
  const trail = [];
  const ask = () => JSON.stringify({remove,why:'isolate'});
  const advise = adviser({ root,id:group.id,binary:'fixture',matrix,emit:e=>trail.push(e.kind),ask });
  const follow = { row:matrix.cases[0].row,value:ex.value };
  const report = advise(follow);
  assert.equal(report.after,0);
  assert.ok(report.before > 0);
  assert.equal(advise(follow).cached,true);
  assert.deepEqual(trail,['tirion.start','tirion.finished']);
  assert.equal(trial(matrix,{ remove:[] },follow).outcome,'withheld');
  assert.equal(matrix.report.candidate.properties.foo.maxItems,1);
  assert.equal(requestRepair(join(root,'missing-binary'),'diagnostic'),null);
});

function limitExample() {
  const schema = {
    definitions:{ n:{ type:'number' } }, $ref:'#/definitions/n', minimum:0, maximum:10
  };
  const examples = [11,1].map((value, index) => ({ name: String(value), index, value, expected:true }));
  return baseline({ schema, examples, rows:examples });
}

test('a disk hit reuses the proposed edit and measures the new follow-up', t => {
  const matrix = limitExample();
  const task = { id:'range', verdict:matrix.verdict, primary:[11,1], extra:[], omitted:0 };
  for (const values of [[13,-1],[-1,13]]) {
    const root = tmp(t);
    let calls = 0;
    const ask = () => {
      calls++;
      return JSON.stringify({ remove:['/maximum'], why:'controlled edit' });
    };
    const entries = values.map((value, i) => {
      const run = adviser({root, id:task.id, binary:'fixture', matrix, emit:()=>{}, ask});
      const row = matrix.report.evaluate({ name:'follow', value });
      const patch = run({row, value});
      assert.equal(patch.outcome, value === 13 ? 'matched' : 'withheld');
      assert.equal(Boolean(patch.cached), i > 0);
      assert.equal(Object.hasOwn(patch, 'advice'), false);
      return {patch, rows:[row], verdict:{reasons:[]}, choices:[], sound:false};
    });
    assert.equal(calls,1);
    assert.equal(entries[0].patch.requestHash, entries[1].patch.requestHash);
    const group = aggregate(task, entries);
    assert.equal(group.verdict.decision,'hold');
    assert.deepEqual(group.repairs.map(x => x.outcome), ['withheld']);
  }
});

test('a prior rejection stays rejected and an invalid cached edit cannot claim a match', t => {
  const root = tmp(t);
  const id = 'range';
  const matrix = limitExample();
  const run = adviser({ root, id, matrix, binary:'fixture', emit:()=>{}, ask:()=>assert.fail('unexpected request') });
  const pair = {value:13, row:matrix.report.evaluate({name:'follow', value:13})};
  const file = join(root,'advice',digest(id)+'.json');
  for (const outcome of ['rejected','unavailable']) {
    writeAtomic(file,{outcome});
    assert.equal(run(pair).outcome,outcome);
  }
  writeAtomic(file,{outcome:'matched'});
  assert.equal(run(pair).outcome,'invalid');
  writeAtomic(file,{outcome:'matched',advice:{remove:['/$ref']}});
  assert.equal(run(pair).outcome,'invalid');
});

test('group priority promotes disagreements before routine cases', () => {
  const sample = { verdict: { calc: {} },report: { changes:[] },flags:[] };
  for (const [field,n] of [['contradictions',1],['candidateErrors',2]]) {
    assert.equal(priority({ ...sample,verdict:{ calc:{ [field]:1 } } }),n);
  }
  assert.equal(priority({ ...sample,report:{ changes:['tuple'] } }),3);
  assert.equal(priority({ ...sample,flags:['risk'] }),4);
});
