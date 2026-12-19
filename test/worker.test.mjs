import { createServer } from 'node:http';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { argumentsFor } from '../src/args.mjs';
import { execute } from '../src/run.mjs';
import { finish } from '../src/publish.mjs';
import { load } from '../src/files.mjs';
import { localModel } from '../src/provider.mjs';
import { pick } from '../src/choices.mjs';
import { proposals } from '../src/probes.mjs';

const sample = 'examples/coordinates.json';

async function fixture(t) {
  const out = mkdtempSync(join(tmpdir(),'ferry-tests-'));
  const requests = [];
  const server = createServer(async (req,res) => {
    let text = '';
    for await (const chunk of req) text += chunk;
    requests.push(JSON.parse(text));
    const content = requests.length % 2 ? '{"probe":"p0","why":"test"}' : '{"probe":"q0","next":"test"}';
    const message = { role: 'assistant', content };
    const body = { id: 'test', model: 'unit', object: 'chat.completion', created: 1,
      choices: [{ index: 0, message, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 } };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => {
    server.close();
    rmSync(out,{ recursive: true, force: true });
  });
  const endpoint = 'http://127.0.0.1:' + server.address().port + '/v1';
  const args = ['--run','fixture','--model','unit','--endpoint',endpoint,'--sample',sample];
  return { args, requests, out };
}

test('an isolated provider fixture exercises the real runner and a second invocation', async t => {
  const { args, requests, out } = await fixture(t);
  const config = { ...argumentsFor([...args,'--limit','6','--extend']), out };
  const first = await execute(config,finish);
  assert.equal(first.newResults,6);
  assert.ok(first.pending > 0);
  assert.equal(first.proposed,0);
  assert.equal(requests.length,12);
  const report = load(first.report);
  assert.equal(report.groups[0].delivery.reason,'pending evidence');
  assert.equal(report.summary.fallbacks,0);
  assert.equal(report.summary.probes,12);
  const replay = await execute(config,finish);
  assert.equal(replay.reused,6);
  assert.equal(requests.length,12);
  const events = readFileSync(join(out,'events.jsonl'),'utf8').trim().split('\n').map(x => JSON.parse(x));
  assert.equal(events.filter(e => e.kind === 'committed').length,6);
  await assert.rejects(execute({ ...config,model:'another' }),/Corpus, model or engine/);
});

test('a fully examined group still needs a real gate', async t => {
  const { args, out } = await fixture(t);
  const result = await execute({ ...argumentsFor(args), out },finish);
  assert.equal(result.pending,0);
  assert.equal(result.newResults,5);
  assert.equal(result.gate.pass,false);
  assert.equal(result.proposed,0);
});

test('reject ambiguous input or invalid limits', () => {
  const args = ['--run','test','--model','demo','--endpoint','loopback','--sample',sample];
  assert.throws(() => argumentsFor([]));
  for (const tail of [['--store','tmp'],['--minutes','0'],['--limit','-1'],['--limit','0.3']]) {
    assert.throws(() => argumentsFor([...args,...tail]));
  }
});

test('only local completions endpoints are allowed', () => {
  for (const endpoint of ['https://127.0.0.1/v1','http://example.org/v1','http://127.0.0.1/v2','http://127.0.0.1/v1?a=1']) {
    assert.throws(() => localModel({ endpoint,model:'test' }));
  }
  assert.throws(() => localModel({ endpoint:'http://127.0.0.1/v1',model:'' }));
});

test('invalid or repeated probe IDs are counted and replaced deterministically', () => {
  const ids = ['p0','p1'];
  assert.equal(pick('invalid',ids).fallback,true);
  assert.equal(pick('{"probe":"p0"}',ids,['p0']).probe,'p1');
  assert.equal(pick('{"probe":"p1"}',ids).fallback,false);
  assert.equal(pick('{"probe":"other"}',ids).probe,'p0');
});

test('bounded mutation leaves objects intact and covers dependencies', () => {
  const original = { required: 1, partner: 2, ferryExtra: 3, z: 4 };
  const schema = { dependencies: { required: ['partner'] }, required: ['required'] };
  const result = proposals(original,schema);
  assert.equal(result[0].label,'remove dependency partner');
  assert.equal(result[0].value.partner,undefined);
  assert.equal(original.partner,2);
  for (const value of [true,false,null,0,1,-1,'🐚','',[],[2],{},original]) {
    const variants = proposals(value,schema);
    assert.ok(variants.length >= 2 && variants.length <= 12);
    assert.deepEqual(proposals(value,schema),variants);
    assert.equal(new Set([value,...variants.map(v => v.value)].map(v => JSON.stringify(v))).size,variants.length+1);
  }
});
