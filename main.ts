// JSONL object filter.
//
// Reads the single /input/<id>.in file the grader provides and writes
// /output/<id>.out holding, in input order, every line that is exactly
// one JSON object (RFC 8259), byte for byte as read, each followed by
// one LF. Every other line is dropped and leaves nothing behind.
//
// Line splitting is done on raw bytes: a line ends at an LF byte (0x0A)
// and nowhere else. A CR is part of its line (JSON counts it as white
// space, so a CRLF-ended object passes and is written back with its CR
// before the LF), a final line without an LF is still a line, a file
// ending in LF has no extra line after it, and an empty file has no
// lines at all. The output file is always written, even when it is
// empty, and the program exits 0.
//
// Whether a line passes is decided by JSON.parse, whose grammar is
// exactly RFC 8259's: duplicate keys, empty keys, "__proto__", numbers
// of any magnitude (1e400, 9007199254740993) and escaped lone surrogate
// halves all pass; raw control characters in strings, escapes the RFC
// does not name, leading-zero / plus-signed / trailing-dot numbers,
// single quotes, bare keys, trailing commas, comments, and any second
// value or other trailing content on the line all fail. White space
// beside or inside the object may only be space, tab or CR (LF cannot
// occur inside a line); a no-break space, form feed, U+2028 or NUL
// makes the line malformed, while those same characters inside a
// string are fine. Arrays (even of objects), strings (even holding an
// object's text), numbers, true, false, null, blank lines and
// white-space-only lines are dropped.
//
// The kept bytes are the input's own bytes, never re-encoded or
// re-serialized, so white space, number spellings, escapes, key order
// and repeated keys survive untouched. The whole input (at most
// 20,000,000 bytes by the brief) is read once; only lines whose first
// non-white-space byte is "{" can be objects, so only those are decoded
// and parsed, and the answer is assembled with one concatenation and
// one write. That keeps the largest cases far inside the time limit
// and avoids any per-line file or quadratic string work.

import {
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  statSync,
} from "node:fs";
import { join } from "node:path";

const LF = 0x0a;
const CR = 0x0d;
const TAB = 0x09;
const SPACE = 0x20;
const OPEN_BRACE = 0x7b; // "{"

// The grader uses /input and /output; the environment overrides exist
// only so the program can be exercised locally against other folders.
const inputDir = process.env.JSONL_INPUT_DIR || "/input";
const outputDir = process.env.JSONL_OUTPUT_DIR || "/output";

const names = readdirSync(inputDir)
  .filter(
    (name) =>
      name.endsWith(".in") && statSync(join(inputDir, name)).isFile(),
  )
  .sort();
if (names.length === 0) {
  throw new Error("no .in file in " + inputDir);
}
const inputName = names[0];
const id = inputName.slice(0, inputName.length - ".in".length);

const data: Buffer = readFileSync(join(inputDir, inputName));

// Slices of `data` to write, each kept line followed by a shared LF.
const kept: Buffer[] = [];
const newline = Buffer.from([LF]);
let keptBytes = 0;

let start = 0;
while (start < data.length) {
  let end = data.indexOf(LF, start);
  if (end === -1) end = data.length; // final line with no LF after it

  // First byte that is not JSON white space (space, tab, CR; an LF
  // cannot occur inside a line). Only "{" can begin an object, so
  // every other line -- blank, white-space-only, array, string,
  // number, literal, or junk -- is dropped without parsing.
  let i = start;
  while (i < end && (data[i] === SPACE || data[i] === TAB || data[i] === CR)) {
    i++;
  }

  if (i < end && data[i] === OPEN_BRACE) {
    let value: unknown;
    let parsed = true;
    try {
      value = JSON.parse(data.toString("utf8", start, end));
    } catch {
      parsed = false;
    }
    if (
      parsed &&
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      kept.push(data.subarray(start, end), newline);
      keptBytes += end - start + 1;
    }
  }

  start = end + 1;
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, id + ".out"), Buffer.concat(kept, keptBytes));
