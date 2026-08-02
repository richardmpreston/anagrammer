// Self-check: node test.js
// Pulls the engine out of index.html so there is exactly one copy of it.
import { readFileSync } from 'fs';
import assert from 'assert';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const src = html.match(/<script id="worker-src"[^>]*>([\s\S]*?)<\/script>/)[1];

// the worker's globals, stubbed
const sandbox = { onmessage: null, postMessage: () => {}, fetch: null };
const load = new Function('self', `with (self) { ${src}; return { build, solve, setDict: d => dict = d }; }`);
const { build, solve, setDict } = load(sandbox);

const WORDS = ['dormitory', 'dirty', 'room', 'moody', 'trio', 'cat', 'act', 'tac', 'a', 'listen', 'silent', 'enlist'];
setDict(build(WORDS.join('\n')));

const run = (phrase, o = {}) =>
  solve(phrase, { maxWords: 2, pattern: '', msLimit: 5000, max: 5000, ...o }).solutions.sort();

// single word
assert.deepStrictEqual(run('listen', { maxWords: 1 }), ['enlist', 'listen', 'silent']);

// two words, and no permuted duplicates ("dirty room" but not "room dirty")
assert.deepStrictEqual(run('dormitory'), ['dirty room', 'dormitory']);

// words under 2 letters are excluded, so 'act' has no 1-letter partners
assert.deepStrictEqual(run('act', { maxWords: 2 }), ['act', 'cat', 'tac']);

// checking letters filter; positions count letters only, spaces in the answer don't shift them
assert.deepStrictEqual(run('dormitory', { pattern: '....yroom' }), ['dirty room']);
assert.deepStrictEqual(run('dormitory', { pattern: 'do.......' }), ['dormitory']);
assert.deepStrictEqual(run('dormitory', { pattern: 'z........' }), []);

// wrong-length pattern is rejected, not silently ignored
assert.strictEqual(
  solve('dormitory', { maxWords: 2, pattern: 'abc', msLimit: 5000, max: 5000 }).patMismatch, 9);

// non-letters in the phrase are ignored
assert.deepStrictEqual(run('DOR-MIT ORY!', { maxWords: 1 }), ['dormitory']);

// letters may repeat across words but each letter is used exactly once
assert.deepStrictEqual(run('catcat'),
  ['act act', 'act tac', 'cat act', 'cat cat', 'cat tac', 'tac tac']);

// the solution cap stops the search and says so
const capped = solve('catcat', { maxWords: 2, pattern: '', msLimit: 5000, max: 2 });
assert.strictEqual(capped.solutions.length, 2);
assert.strictEqual(capped.capped, true);

console.log('ok');
