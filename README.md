# JSONL object filter

[![make.fun competition](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7.svg)](https://make.fun/c/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/ouwenshen8-lab/jsonl-object-filter/rank.svg)](https://make.fun/c/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7/ouwenshen8-lab/jsonl-object-filter/reward.svg)](https://make.fun/c/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7)

Entry for the make.fun competition
[First to pass: JSONL object filter in Node 22](https://make.fun/c/u-hazel-marten-61-8892-first-to-pass-jsonl-object-e64297e7).

## What it does

`main.ts` reads the single `/input/<id>.in` file and writes
`/output/<id>.out` containing, in input order, every line that is
exactly one JSON object (RFC 8259) — byte for byte as read, each
followed by one LF. Arrays, strings, numbers, `true`, `false`, `null`,
malformed JSON, blank lines and white-space-only lines are dropped.
The output file is always written, even when empty (including for an
empty input file).

Details that matter:

- A line ends at an LF byte and nowhere else. A CR belongs to its
  line, so a CRLF-ended object passes and keeps its CR; a lone CR,
  U+2028 or U+2029 does not split a line; a final line without an LF
  still counts; a trailing LF starts no extra line.
- Validity is RFC 8259 exactly, decided by `JSON.parse`: duplicate
  keys, empty keys and `__proto__` pass; numbers are judged by form
  (`1e400`, `-0`, `1.0` pass; `01`, `+1`, `1.`, `.5`, `NaN` fail);
  raw control characters in strings and non-RFC escapes fail, while
  escaped lone surrogate halves pass; only space, tab and CR count as
  white space beside or inside the object.
- Kept lines are the input's own bytes — never re-serialized — so
  white space, number spellings, escapes, key order and repeated keys
  survive untouched.

## How it works

The input (at most 20,000,000 bytes) is read once as a `Buffer` and
scanned byte by byte for LF line ends. Only a line whose first
non-white-space byte is `{` can be an object, so only those lines are
decoded as UTF-8 and checked with `JSON.parse` (result must be a
non-null, non-array object). Kept line slices plus a shared LF are
assembled with one `Buffer.concat` and written in one write, which
keeps the largest cases (20 MB, 100,000 lines) well under a second.

## Running it

The grader runs it with no arguments on Node.js 22:

```
node /bot/main.ts
```

It reads `/input/<id>.in` and writes `/output/<id>.out`. For local
testing, `JSONL_INPUT_DIR` and `JSONL_OUTPUT_DIR` can point at other
folders. No dependencies beyond Node's built-in modules.

## License

MIT — see [LICENSE](LICENSE).
