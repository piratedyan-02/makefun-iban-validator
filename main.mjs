// Fastest Bulk IBAN Checksum Validator for make.fun (Node, no dependencies).
//
// One candidate IBAN per line. Spaces are stripped and letters uppercased.
// Output per line: "<CC> VALID" or "<CC> INVALID", where CC is the first two
// characters when both are ASCII letters, otherwise "XX".
// Valid means: length 15..34, /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the ISO 13616
// mod-97 check (first 4 chars moved to the end, A-Z -> 10-35) equals 1.
//
// Harness mode reads /input/<id>.in and writes /output/<id>.out (honouring
// MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR); otherwise stdin -> stdout, which
// is how the bounty's public sample is run.
//
// Speed: one pass over the raw bytes, no per-line string allocation. The
// normalized line is kept in a fixed 34-byte scratch buffer (longer lines
// are invalid anyway, only their length and first two bytes still matter),
// and output is written into a growable byte buffer.
import { readdirSync, readFileSync, readSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';

const VALID = [32, 86, 65, 76, 73, 68, 10]; // " VALID\n"
const INVALID = [32, 73, 78, 86, 65, 76, 73, 68, 10]; // " INVALID\n"

function isLetter(c) {
  return c >= 65 && c <= 90; // A-Z (already uppercased)
}

function processBuffer(buf) {
  let out = new Uint8Array(Math.max(1024, buf.length + 64));
  let outLen = 0;
  const line = new Uint8Array(34); // normalized bytes, first 34 kept
  let len = 0; // normalized length of the current line
  let dirty = false; // current line has any byte at all (even just spaces)

  function emit() {
    if (outLen + 11 > out.length) {
      const bigger = new Uint8Array(out.length * 2);
      bigger.set(out);
      out = bigger;
    }
    let cc0 = 88; // 'X'
    let cc1 = 88;
    if (len >= 2 && isLetter(line[0]) && isLetter(line[1])) {
      cc0 = line[0];
      cc1 = line[1];
    }
    let valid = false;
    if (len >= 15 && len <= 34 && isLetter(line[0]) && isLetter(line[1]) &&
        line[2] >= 48 && line[2] <= 57 && line[3] >= 48 && line[3] <= 57) {
      valid = true;
      for (let i = 4; i < len; i++) {
        const c = line[i];
        if (!((c >= 48 && c <= 57) || isLetter(c))) {
          valid = false;
          break;
        }
      }
      if (valid) {
        // Mod-97 over the rearranged IBAN: chars 4..end, then 0..3.
        let rem = 0;
        for (let k = 0; k < len; k++) {
          const c = line[k < len - 4 ? k + 4 : k - (len - 4)];
          if (c >= 48 && c <= 57) {
            rem = (rem * 10 + (c - 48)) % 97;
          } else {
            rem = (rem * 100 + (c - 55)) % 97; // A=10 .. Z=35
          }
        }
        valid = rem === 1;
      }
    }
    out[outLen++] = cc0;
    out[outLen++] = cc1;
    const suffix = valid ? VALID : INVALID;
    for (let i = 0; i < suffix.length; i++) out[outLen++] = suffix[i];
    len = 0;
    dirty = false;
  }

  for (let i = 0; i < buf.length; i++) {
    let c = buf[i];
    if (c === 10) { // LF ends the line
      emit();
      continue;
    }
    if (c === 13 && (i + 1 >= buf.length || buf[i + 1] === 10)) {
      continue; // CR of a CRLF ending (or a trailing CR) is not part of the line
    }
    dirty = true;
    if (c === 32) continue; // strip spaces
    if (c >= 97 && c <= 122) c -= 32; // uppercase a-z
    if (len < 34) line[len] = c;
    len++;
  }
  if (dirty) emit(); // last line without a trailing newline
  return out.subarray(0, outLen);
}

function readStdin() {
  const chunks = [];
  const chunk = Buffer.allocUnsafe(1 << 20);
  for (;;) {
    let n;
    try {
      n = readSync(0, chunk, 0, chunk.length, null);
    } catch (err) {
      if (err && err.code === 'EAGAIN') continue;
      throw err;
    }
    if (n === 0) break;
    chunks.push(Buffer.from(chunk.subarray(0, n)));
  }
  return Buffer.concat(chunks);
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let files = [];
if (existsSync(inputDir)) {
  files = readdirSync(inputDir).filter((name) => name.endsWith('.in'));
}
if (files.length > 0) {
  mkdirSync(outputDir, { recursive: true });
  for (const name of files) {
    const data = readFileSync(inputDir + '/' + name);
    writeFileSync(outputDir + '/' + name.slice(0, -3) + '.out', processBuffer(data));
  }
} else {
  writeFileSync(1, processBuffer(readStdin()));
}
