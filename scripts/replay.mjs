// Offline demonstration. Only two recorded responses can be served, keyed by message hash.
import { createServer } from 'node:http';
import { once } from 'node:events';
import { load, digest } from '../src/files.mjs';

export async function start() {
  const capture = load(new URL('../examples/recording.json',import.meta.url));
  const { model, replies } = capture;
  let requests = 0;
  const server = createServer(async (request,response) => {
    try {
      if (request.method !== 'POST' || request.url !== '/v1/chat/completions') throw new Error();
      let raw = '';
      for await (const chunk of request) {
        raw += chunk;
        if (raw.length > 50000) throw new Error();
      }
      const body = JSON.parse(raw);
      const recorded = replies.find(r => r.request === digest(body.messages));
      if (!recorded || body.model !== model) throw new Error();
      requests++;
      if (requests === 2) return; // The test parent kills this in-flight request.
      const message = { role:'assistant',content:recorded.text };
      response.writeHead(200, { 'Content-Type':'application/json' });
      response.end(JSON.stringify({ model, object:'chat.completion', id:'local-replay',
        choices:[{ index:0, finish_reason:'stop', message }] }));
    } catch {
      response.writeHead(400);
      response.end('This is an offline replay of the coordinate example only.');
    }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return { model, endpoint:'http://127.0.0.1:' + server.address().port + '/v1', stop:() => server.close() };
}
