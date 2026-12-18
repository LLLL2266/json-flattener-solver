import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const files = readdirSync(inputDir).filter(f => f.endsWith('.in'));
if (files.length === 0) process.exit(0);
const stem = files[0].slice(0, -3);

const inputData = readFileSync(join(inputDir, `${stem}.in`), 'utf8');
const rows = JSON.parse(inputData);

if (!Array.isArray(rows)) {
  writeFileSync(join(outputDir, `${stem}.out`), '\n');
  process.exit(0);
}

const cols = Object.create(null);
const allFlatRows = [];
const QUOTE_REGEX = /[,\n\r"]/;

for (let i = 0; i < rows.length; i++) {
  const row = rows[i];
  const flat = [];
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    const stackKeys = [''];
    const stackObj = [row];
    const stackIter = [Object.keys(row)];
    const stackIdx = [0];
    let depth = 0;

    while (depth >= 0) {
      const keys = stackIter[depth];
      const idx = stackIdx[depth];
      if (idx < keys.length) {
        const key = keys[idx];
        stackIdx[depth] = idx + 1;
        const val = stackObj[depth][key];
        const prefix = stackKeys[depth];
        const fullKey = prefix ? prefix + '.' + key : key;

        if (val !== null && typeof val === 'object') {
          if (Array.isArray(val)) {
            const s = JSON.stringify(val);
            const cell = QUOTE_REGEX.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
            flat.push(fullKey, cell);
            cols[fullKey] = 1;
          } else {
            const nextKeys = Object.keys(val);
            if (nextKeys.length > 0) {
              depth++;
              stackKeys[depth] = fullKey;
              stackObj[depth] = val;
              stackIter[depth] = nextKeys;
              stackIdx[depth] = 0;
            }
          }
        } else if (val === null || val === undefined) {
          flat.push(fullKey, '');
          cols[fullKey] = 1;
        } else {
          let cell;
          if (typeof val === 'string') {
            cell = QUOTE_REGEX.test(val) ? '"' + val.replaceAll('"', '""') + '"' : val;
          } else {
            cell = '' + val;
          }
          flat.push(fullKey, cell);
          cols[fullKey] = 1;
        }
      } else {
        depth--;
      }
    }
  }
  allFlatRows.push(flat);
}

const names = Object.keys(cols).sort();
const numCols = names.length;

const nameToIdx = Object.create(null);
for (let i = 0; i < numCols; i++) {
  nameToIdx[names[i]] = i;
}

const commaRuns = new Array(numCols + 1);
for (let i = 0; i <= numCols; i++) {
  commaRuns[i] = ','.repeat(i);
}

const headerLine = (numCols === 0 ? '' : names.map(n => (QUOTE_REGEX.test(n) ? '"' + n.replaceAll('"', '""') + '"' : n)).join(',')) + '\n';

let out = headerLine;

if (numCols === 0) {
  for (let r = 0; r < allFlatRows.length; r++) {
    out += '\n';
  }
} else {
  for (let r = 0; r < allFlatRows.length; r++) {
    const flat = allFlatRows[r];
    const len = flat.length;
    if (len === 0) {
      out += commaRuns[numCols - 1] + '\n';
      continue;
    }

    const pairs = [];
    for (let j = 0; j < len; j += 2) {
      const idx = nameToIdx[flat[j]];
      if (idx !== undefined) {
        pairs.push({ idx, cell: flat[j + 1] });
      }
    }

    pairs.sort((a, b) => a.idx - b.idx);

    let line = '';
    let lastIdx = -1;
    const pLen = pairs.length;
    for (let k = 0; k < pLen; k++) {
      const p = pairs[k];
      const idx = p.idx;
      const cell = p.cell;
      const diff = idx - lastIdx;
      if (diff > 1) {
        line += commaRuns[diff - 1];
      } else if (lastIdx !== -1) {
        line += ',';
      }
      line += cell;
      lastIdx = idx;
    }
    const tailDiff = numCols - 1 - lastIdx;
    if (tailDiff > 0) {
      line += commaRuns[tailDiff];
    }
    out += line + '\n';
  }
}

writeFileSync(join(outputDir, `${stem}.out`), out);
SESSION_DONE
