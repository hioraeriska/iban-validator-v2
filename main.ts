import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Bulk IBAN validator, built for CPU time net of startup.
//
// One native newline search per line, then one byte scan of that line:
// no string decoding, no regex, no BigInt, no per-line allocation, and
// answers written straight into a preallocated buffer. A line is dropped
// as soon as it is known invalid (bad leading letters, a letter among the
// check digits, a bad byte, or a 35th character), because the newline
// position is already known and the rest never needs scanning.
//
// Checksum: the rotated number is B followed by A, where A is the first
// four characters converted (two letters worth two digits each, plus the
// two check digits: always six digits) and B is the converted remainder.
// Mod 97 that is (B * 10^6 + A) mod 97, and 10^6 mod 97 is 27, so the
// head is folded in arithmetically instead of being re-scanned. B is
// accumulated as an exact integer, two digits at a time when a digit pair
// allows it, and reduced mod 97 only past a large threshold; every
// intermediate stays below 2^53, so the arithmetic is exact.

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let name = '';
for (const entry of readdirSync(inDir)) if (entry.endsWith('.in')) name = entry;
const buf = readFileSync(inDir + '/' + name);

// Byte values: digits 0..9, letters of either case 10..35, else -1.
// The multiplier is 10 for a digit and 100 for a letter.
const val = new Int16Array(256).fill(-1);
const mul = new Uint8Array(256);
for (let d = 0; d < 10; d++) { val[48 + d] = d; mul[48 + d] = 10; }
for (let l = 0; l < 26; l++) {
  val[65 + l] = 10 + l; mul[65 + l] = 100;
  val[97 + l] = 10 + l; mul[97 + l] = 100;
}

const len = buf.length;
let out = Buffer.allocUnsafe((len >> 1) + 1024);
let o = 0;
let pos = 0;
while (pos < len) {
  let end = buf.indexOf(10, pos);
  if (end < 0) end = len;
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }
  let i = pos;
  let n = 0;        // non-space characters seen
  let c1 = 88;      // country letters, 'X' until proven otherwise
  let c2 = 88;
  let check = 0;    // the two check digits as a number
  let acc = 0;      // converted remainder, reduced mod 97 when large
  let bad = 0;      // 1 = invalid with country code, 2 = answer XX
  while (i < end) {
    const b = buf[i++];
    if (b === 32) continue;
    n++;
    if (n === 1) {
      c1 = b >= 97 && b <= 122 ? b - 32 : b;
      if (c1 < 65 || c1 > 90) { bad = 2; break; }
      continue;
    }
    if (n === 2) {
      c2 = b >= 97 && b <= 122 ? b - 32 : b;
      if (c2 < 65 || c2 > 90) { bad = 2; break; }
      continue;
    }
    if (n <= 4) {
      if (b < 48 || b > 57) { bad = 1; break; }
      check = check * 10 + b - 48;
      continue;
    }
    if (n > 34) { bad = 1; break; }
    if (b >= 48 && b <= 57 && i < end && n < 34) {
      const b2 = buf[i];
      if (b2 >= 48 && b2 <= 57) {
        i++; n++;
        acc = acc * 100 + (b - 48) * 10 + b2 - 48;
        if (acc > 8e13) acc %= 97;
        continue;
      }
    }
    const v = val[b];
    if (v < 0) { bad = 1; break; }
    acc = acc * mul[b] + v;
    if (acc > 8e13) acc %= 97;
  }
  let ok = 0;
  if (!bad && n >= 15) {
    const head = ((c1 - 55) * 10000 + (c2 - 55) * 100 + check) % 97;
    ok = ((acc % 97) * 27 + head) % 97 === 1;
  }
  if (bad === 2 || n < 2) { c1 = 88; c2 = 88; }
  out[o] = c1; out[o + 1] = c2; out[o + 2] = 32;
  if (ok) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73;
    out[o + 7] = 68; out[o + 8] = 10; o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
  pos = end + 1;
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
