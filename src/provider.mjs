import { digest } from './files.mjs';
import { chatCompletionsModel } from '@future-agi/omega-core';

/**
 * Creates a local model configuration for the Draft Ferry service.
 * Validates the loopback endpoint for an isolated, tool-free generation.
 */
export function localModel({ endpoint, model }, emit = () => {}) {
  const url = new URL(endpoint);

  // Security checks for local endpoints
  if (url.protocol !== 'http:') {
    throw new Error('Protocol not allowed: must be http:');
  }
  if (url.hostname !== '127.0.0.1') {
    throw new Error('Hostname not allowed: must be 127.0.0.1');
  }
  if (url.pathname !== '/v1' && url.pathname !== '/v1/') {
    throw new Error('Pathname not allowed: must be /v1');
  }
  if (url.username || url.password || url.hash || url.search) {
    throw new Error('Endpoint contains forbidden credentials or query params');
  }
  if (!model || model.trim() === '') {
    throw new Error('Model name is required');
  }

  const baseUrl = url.origin + '/v1';
  const fetchLocal = async (target, options) => {
    if (String(target) !== baseUrl + '/chat/completions') throw new Error('Unexpected model route');
    const data = JSON.parse(options.body);
    delete data.max_completion_tokens;
    Object.assign(data, { max_tokens: 164, temperature: 0.2, stream: false });
    const started = Date.now();
    emit({ kind: 'http.start', model, request: digest(data.messages), bytes: Buffer.byteLength(options.body) });
    const response = await fetch(target, { ...options, body: JSON.stringify(data), redirect: 'error' });
    emit({ kind: 'http.headers', status: response.status, ms: Date.now() - started });
    return response;
  };
  return chatCompletionsModel({
    id: 'ferry-local', model, baseUrl, retry: false, timeoutMs: 180000, fetch: fetchLocal
  });
}
