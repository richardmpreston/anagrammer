# Anagrammer

A single-page anagram solver. No backend, no dependencies, no build step — open
`index.html` from any web server and it works.

Inspired by [Andy's Anagram Solver](https://www.ssynth.co.uk/~gay/anagram.html),
which has been running since the 1990s.

## Use

Type a word or phrase and press Solve. Options:

- **Checking letters** — letters you already know, e.g. `.y.e...c.s.`. Any
  non-letter means "unknown". Spaces in the answer don't shift the positions,
  so `dormitory` with `....yroom` finds `dirty room`.
- **Max words** — how many words a solution may use. Beyond 3 the search
  explodes; 4 will usually hit the time limit on a long phrase.
- **Sort** — A–Z, Z–A, or Longest (longest word first).
- **Time limit** — under the gear, since it is set once and forgotten.
  Searching stops there and says so, as does the 5,000-solution cap. Results
  appear 200 at a time — rendering all 5,000 made the page 129 screens tall
  on a phone.

Answers sit on a cream tile set in Charter, borrowing the palette and the
serif from the home-screen icon; Charter ships with iOS and macOS, so the
page still opens instantly offline. The tile is laid out in columns whose
width follows the longest answer, so single words tile up several abreast
while long phrases keep a column each instead of wrapping mid-answer.

## Run it

Any static server will do:

```sh
python3 -m http.server 8779
```

## How it works

Each word is reduced to a 26-element letter-count vector. Solving prefilters
the dictionary to words whose letters fit inside the phrase (usually a few
thousand of the 224k), sorts them longest-first, then recurses: take a word,
subtract its letters, recurse on the remainder, put them back. A solution is
found when no letters remain. Candidates are only ever taken from the current
index forward, so `dirty room` is found but `room dirty` is not.

Andy's original used a letter-trie crunched to a twentieth of its size, because
it had to fit in 1 MB of RAM on an 8086. That constraint is long gone, and the
prefilter prunes just as hard for far less code.

The engine runs in a Web Worker, so the page stays responsive during a long
search.

## Dictionary

`words.txt` is built from [SCOWL/ESDB](https://wordlist.aspell.net) size 80,
British (`-ise`) and American spellings merged, lowercased, letters only:

```sh
for s in GBs US; do
  curl -s "http://app.aspell.net/create?max_size=80&spelling=$s&max_variant=1&diacritic=strip&special=hacker&download=wordlist&encoding=utf-8&format=inline" \
  | sed '1,/^---$/d'
done | tr 'A-Z' 'a-z' | grep -x '[a-z][a-z]*' | sort -u > words.txt
```

That gives 223,854 words with inflections (`boxes`, `running`, `bigger`) and
proper nouns (`london`, `shakespeare`). Size 80 also drags in some
abbreviations — `ordn`, `omro` — which is the price of the coverage. Drop to
`max_size=70` for ~168k cleaner but narrower words.

SCOWL is © 2000–2026 Kevin Atkinson and free to redistribute provided the
copyright notice travels with it — see [COPYING.words.txt](COPYING.words.txt).

## Tests

```sh
node test.js
```

Asserts the engine by extracting it from `index.html`, so there is only ever
one copy of the code.
