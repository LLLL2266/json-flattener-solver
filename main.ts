import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const files = readdirSync(inputDir).filter(f => f.endsWith('.in'));
if (files.length === 0) process.exit(0);
const stem = files[0].slice(0, -3);

const rawInput = readFileSync(join(inputDir, files[0]), 'utf8');
const data = JSON.parse(rawInput);

if (!Array.isArray(data)) {
  writeFileSync(join(outputDir, stem + '.out'), '\n');
  process.exit(0);
}

const cols = Object.create(null);
const rows = new Array(data.length);
const quoteRegex = /[",\n\r]/;

function escapeCell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') {
    if (quoteRegex.test(v)) {
      return '"' + v.replaceAll('"', '""') + '"';
    }
    return v;
  }
  if (Array.isArray(v)) {
    const s = JSON.stringify(v);
    if (quoteRegex.test(s)) {
      return '"' + s.replaceAll('"', '""') + '"';
    }
    return s;
  }
  return '' + v;
}

function walk(obj, prefix, flat) {
  for (const k in obj) {
    const val = obj[k];
    const name = prefix ? prefix + '.' + k : k;
    if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
      walk(val, name, flat);
    } else {
      cols[name] = 1;
      flat.push(name, escapeCell(val));
    }
  }
}

for (let i = 0; i < data.length; i++) {
  const row = data[i];
  const flat = [];
  if (row !== null && typeof row === 'object' && !Array.isArray(row)) {
    walk(row, '', flat);
  }
  rows[i] = flat;
}

const names = Object.keys(cols).sort();
const nameMap = Object.create(null);
for (let i = 0; i < names.length; i++) {
  nameMap[names[i]] = i;
}

const numCols = names.length;
const commaRuns = new Array(numCols + 2);
for (let i = 0; i <= numCols + 1; i++) {
  commaRuns[i] = ','.repeat(i);
}

const escapedNames = new Array(numCols);
for (let i = 0; i < numCols; i++) {
  const n = names[i];
  escapedNames[i] = quoteRegex.test(n) ? '"' + n.replaceAll('"', '""') + '"' : n;
}

let out = numCols === 0 ? '\n'.repeat(data.length + 1) : escapedNames.join(',') + '\n';

if (numCols > 0) {
  for (let i = 0; i < data.length; i++) {
    const flat = rows[i];
    const len = flat.length;
    if (len === 0) {
      out += commaRuns[numCols] + '\n';
      continue;
    }

    const pairCount = len >> 1;
    const indices = new Int32Array(pairCount);
    const cells = new Array(pairCount);

    for (let j = 0, p = 0; j < len; j += 2, p++) {
      indices[p] = nameMap[flat[j]];
      cells[p] = flat[j + 1];
    }

    for (let j = 1; j < pairCount; j++) {
      const curIdx = indices[j];
      const curCell = cells[j];
      let k = j - 1;
      while (k >= 0 && indices[k] > curIdx) {
        indices[k + 1] = indices[k];
        cells[k + 1] = cells[k];
        k--;
      }
      indices[k + 1] = curIdx;
      cells[k + 1] = curCell;
    }

    let line = '';
    let lastIdx = -1;
    for (let j = 0; j < pairCount; j++) {
      const idx = indices[j];
      const gap = idx - lastIdx - 1;
      line += commaRuns[gap] + cells[j];
      lastIdx = idx;
    }
    line += commaRuns[numCols - 1 - lastIdx] + '\n';
    out += line;
  }
}

writeFileSync(join(outputDir, stem + '.out'), out);
SESSION_DONE
