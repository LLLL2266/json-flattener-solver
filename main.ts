const fs = require('node:fs');

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let files;
try {
  files = fs.readdirSync(inputDir).filter(f => f.endsWith('.in'));
} catch (e) {
  files = [];
}

if (files.length === 0) {
  process.exit(0);
}

const stem = files[0].slice(0, -3);
const rawInput = fs.readFileSync(inputDir + '/' + files[0], 'utf8');
const rows = JSON.parse(rawInput);

const quoteNeeded = /[,\n\r"]/;

function escapeCell(s) {
  if (quoteNeeded.test(s)) {
    return '"' + s.replaceAll('"', '""') + '"';
  }
  return s;
}

function stringifyCell(v) {
  if (v === null || v === undefined) {
    return '';
  }
  if (typeof v === 'string') {
    return escapeCell(v);
  }
  if (typeof v === 'number' || typeof v === 'boolean') {
    return '' + v;
  }
  return escapeCell(JSON.stringify(v));
}

const cols = Object.create(null);
const flattenedRows = [];

function walk(obj, prefix, flat) {
  for (const k in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      const val = obj[k];
      const fullKey = prefix ? prefix + '.' + k : k;
      if (val !== null && typeof val === 'object' && !Array.isArray(val)) {
        walk(val, fullKey, flat);
      } else {
        cols[fullKey] = 1;
        flat.push(fullKey, stringifyCell(val));
      }
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const row = rows[r];
  const flat = [];
  if (row && typeof row === 'object' && !Array.isArray(row)) {
    walk(row, '', flat);
  }
  flattenedRows.push(flat);
}

const names = Object.keys(cols).sort();
const colCount = names.length;
const colMap = Object.create(null);
for (let i = 0; i < colCount; i++) {
  colMap[names[i]] = i;
}

const escapedNames = new Array(colCount);
for (let i = 0; i < colCount; i++) {
  escapedNames[i] = escapeCell(names[i]);
}
const headerLine = escapedNames.join(',') + '\n';

let output = headerLine;

if (colCount === 0) {
  for (let r = 0; r < rows.length; r++) {
    output += '\n';
  }
} else {
  for (let r = 0; r < flattenedRows.length; r++) {
    const flat = flattenedRows[r];
    const cells = new Array(colCount);
    for (let i = 0; i < colCount; i++) {
      cells[i] = '';
    }
    for (let i = 0; i < flat.length; i += 2) {
      const idx = colMap[flat[i]];
      if (idx !== undefined) {
        cells[idx] = flat[i + 1];
      }
    }
    output += cells.join(',') + '\n';
  }
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputDir + '/' + stem + '.out', output, 'utf8');
