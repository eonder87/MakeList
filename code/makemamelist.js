'use strict';

// data/input/mame/mame*.xml -> data/output/mame.json
// Kullanım: node code/makemamelist.js

const fs = require('node:fs');
const path = require('node:path');

const DATA = path.join(__dirname, '..', 'data');
const INPUT_DIR = path.join(DATA, 'input', 'mame');
const OUTPUT = path.join(DATA, 'output', 'mame.json');

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(text) {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, dec, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    if (dec) return String.fromCodePoint(Number(dec));
    if (Object.hasOwn(ENTITIES, name)) return ENTITIES[name];
    throw new Error(`Bilinmeyen XML entity: ${match}`);
  });
}

// Öznitelik yoksa veya boşsa null döner.
function attribute(tag, name) {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return match && match[1] !== '' ? decode(match[1]) : null;
}

// En yüksek sürümlü mame<sürüm>.xml dosyasını bulur.
function findInput() {
  const files = fs
    .readdirSync(INPUT_DIR)
    .map((file) => ({ file, version: file.match(/^mame(\d+)\.xml$/i)?.[1] }))
    .filter((entry) => entry.version)
    .sort((a, b) => Number(b.version) - Number(a.version));
  if (files.length === 0) throw new Error(`mame<sürüm>.xml bulunamadı: ${INPUT_DIR}`);
  return path.join(INPUT_DIR, files[0].file);
}

// Dosya ~300 MB olduğu için tamamı belleğe alınmadan satır satır okunur.
async function* readLines(file) {
  let rest = '';
  for await (const chunk of fs.createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 20 })) {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) yield line.trim();
  }
  if (rest) yield rest.trim();
}

function newMachine(tag) {
  return {
    name: attribute(tag, 'name'),
    description: null,
    year: null,
    manufacturer: null,
    sourcefile: attribute(tag, 'sourcefile'),
    cloneof: attribute(tag, 'cloneof'),
    romof: attribute(tag, 'romof'),
    sampleof: attribute(tag, 'sampleof'),
    isbios: attribute(tag, 'isbios') === 'yes',
    isdevice: attribute(tag, 'isdevice') === 'yes',
    ismechanical: attribute(tag, 'ismechanical') === 'yes',
    chd: [],
    chdnodump: [],
    status: null,
    emulation: null,
  };
}

async function readMachines(file) {
  const machines = [];
  const names = new Set();
  let machine = null;
  let closed = false;

  for await (const line of readLines(file)) {
    if (line.startsWith('<machine ')) {
      if (machine) throw new Error(`</machine> eksik: ${machine.name}`);
      machine = newMachine(line);
    } else if (line === '</machine>') {
      if (!machine) throw new Error('Beklenmeyen </machine>.');
      if (!machine.name || !machine.description || !machine.sourcefile) {
        throw new Error(`name, description veya sourcefile eksik: ${JSON.stringify(machine)}`);
      }
      if (names.has(machine.name)) throw new Error(`Tekrarlanan name: ${machine.name}`);
      names.add(machine.name);
      machines.push(machine);
      machine = null;
    } else if (line === '</mame>') {
      closed = true;
    } else if (machine) {
      if (line.startsWith('<disk ')) {
        // Disk hangi makinedeyse ona yazılır; dökümü olmayanlar chdnodump'a gider.
        const disk = attribute(line, 'name');
        if (!disk) throw new Error(`disk name eksik: ${machine.name}`);
        const list = attribute(line, 'status') === 'nodump' ? machine.chdnodump : machine.chd;
        if (!list.includes(disk)) list.push(disk);
        continue;
      }
      if (line.startsWith('<driver ')) {
        machine.status = attribute(line, 'status');
        machine.emulation = attribute(line, 'emulation');
        continue;
      }
      const text = line.match(/^<(description|year|manufacturer)>([^<]*)<\/\1>$/);
      if (text) machine[text[1]] = text[2] === '' ? null : decode(text[2]);
    }
  }

  if (!closed) throw new Error('XML eksik: </mame> bulunamadı.');
  if (machines.length === 0) throw new Error('Hiç makine bulunamadı.');
  return machines;
}

async function main() {
  const input = findInput();
  const machines = await readMachines(input);
  machines.sort((a, b) => (a.name < b.name ? -1 : 1));

  fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
  fs.writeFileSync(OUTPUT, JSON.stringify(machines, null, 2) + '\n');

  console.log(`${path.basename(input)}: ${machines.length} kayıt -> ${OUTPUT}`);
}

main().catch((error) => {
  console.error(error.code === 'ENOENT' ? `Dosya bulunamadı: ${error.path}` : error);
  process.exitCode = 1;
});
