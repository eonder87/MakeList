'use strict';

// data/output/mame.json -> data/output/mameromlist.txt
// Kullanım: node code/makemameromlist.js  (önce makemamelist.js çalışmış olmalı)
//
// Her grup: CHD'ler, parent, clone'lar. Gruplar arasında boş satır bulunur.

const fs = require('node:fs');
const path = require('node:path');

const OUTPUT_DIR = path.join(__dirname, '..', 'data', 'output');
const INPUT = path.join(OUTPUT_DIR, 'mame.json');
const OUTPUT = path.join(OUTPUT_DIR, 'mameromlist.txt');

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function makeGroups(machines) {
  const groups = new Map(); // parent adı -> { chds, clones }

  for (const machine of machines) {
    if (!Array.isArray(machine.chd)) {
      throw new Error("mame.json eski: 'chd' anahtarı yok. Önce makemamelist.js'yi çalıştır.");
    }
    if (!machine.cloneof) groups.set(machine.name, { chds: new Set(), clones: [] });
  }

  for (const machine of machines) {
    const parent = machine.cloneof ?? machine.name;
    const group = groups.get(parent);
    if (!group) throw new Error(`Parent bulunamadı: ${machine.name} -> ${parent}`);
    if (machine.cloneof) group.clones.push(machine.name);
    // CHD'ler merged: klonun CHD'si de parent klasöründe durur.
    for (const disk of machine.chd) group.chds.add(`${parent}/${disk}.chd`);
  }
  return groups;
}

function main() {
  const groups = makeGroups(JSON.parse(fs.readFileSync(INPUT, 'utf8')));
  let sets = 0;
  let chds = 0;

  const blocks = [...groups]
    .sort(([a], [b]) => compare(a, b))
    .map(([parent, group]) => {
      sets += 1 + group.clones.length;
      chds += group.chds.size;
      return [...[...group.chds].sort(compare), parent, ...group.clones.sort(compare)].join('\n');
    });

  fs.writeFileSync(OUTPUT, blocks.join('\n\n') + '\n');
  console.log(`${groups.size} grup, ${sets} set, ${chds} CHD -> ${OUTPUT}`);
}

try {
  main();
} catch (error) {
  console.error(error.code === 'ENOENT' ? `Dosya bulunamadı: ${error.path}` : error);
  process.exitCode = 1;
}
