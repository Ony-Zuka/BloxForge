// node test-tokens.js : streamed duplicates are not counted twice.
const assert = require('assert');
const { sumUsage } = require('./tokens');

const line = (id, u) => JSON.stringify({ type: 'assistant', message: { id, usage: u } });
const text = [
  line('a', { input_tokens: 1, output_tokens: 2 }),
  line('a', { input_tokens: 1, output_tokens: 10, cache_read_input_tokens: 100 }),
  line('b', { input_tokens: 5, output_tokens: 5, cache_creation_input_tokens: 7 }),
  'not json', JSON.stringify({ type: 'user' }),
].join('\n');
assert.deepStrictEqual(sumUsage(text), { input: 6, output: 15, cache: 107 });
console.log('OK: tokens summed once per message');
