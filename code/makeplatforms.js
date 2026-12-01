'use strict';

// data/input/launchbox/metadata.xml -> data/output/platforms/<platform>.json
// Kullanım: node code/makeplatforms.js

const fs = require('node:fs');
const path = require('node:path');

const DATA = path.join(__dirname, '..', 'data');
const INPUT = path.join(DATA, 'input', 'launchbox', 'metadata.xml');
const OUTPUT = path.join(DATA, 'output', 'platforms');

const RECORDS = new Set(['Game', 'GameAlternateName']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(text) {
  return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (match, hex, dec, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    if (dec) return String.fromCodePoint(Number(dec));
    if (Object.hasOwn(ENTITIES, name)) return ENTITIES[name];
    throw new Error(`Bilinmeyen XML entity: ${match}`);
  });
}

// Alan yoksa, boşsa veya yalnızca boşluktan oluşuyorsa null döner.
// Etikette öznitelik olabilir: <AlternateName xml:space="preserve">
function field(xml, tag) {
  const match = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`));
  const value = match ? decode(match[1]) : '';
  return value.trim() === '' ? null : value;
}

function databaseId(xml) {
  const id = Number(field(xml, 'DatabaseID') ?? NaN);
  if (!Number.isInteger(id)) throw new Error(`Geçersiz DatabaseID:\n${xml}`);
  return id;
}

// Dosya ~500 MB olduğu için tamamı belleğe alınmadan satır satır okunur.
// (readline, U+2028 gibi karakterlerde de böldüğü için kullanılmadı.)
async function* readLines(file) {
  let rest = '';
  for await (const chunk of fs.createReadStream(file, { encoding: 'utf8', highWaterMark: 1 << 20 })) {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) yield line.endsWith('\r') ? line.slice(0, -1) : line;
  }
  if (rest) yield rest;
}

// Her <Game> ve <GameAlternateName> kaydını ham XML olarak verir.
async function* readRecords(file) {
  let type = null;
  let buffer = [];
  let closed = false;

  for await (const line of readLines(file)) {
    const trimmed = line.trim();
    if (trimmed.includes('<![CDATA[')) throw new Error('CDATA desteklenmiyor.');

    if (type === null) {
      const open = trimmed.match(/^<(\w+)>$/);
      if (open && RECORDS.has(open[1])) type = open[1];
      else if (trimmed === '</LaunchBox>') closed = true;
    } else if (trimmed === `</${type}>`) {
      yield { type, xml: buffer.join('\n') };
      type = null;
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  if (!closed) throw new Error('XML eksik: </LaunchBox> bulunamadı.');
}

function fileName(platform) {
  return platform.replace(/[<>:"/\\|?*\x00-\x1f]/g, '-').trim().replace(/\.+$/, '') + '.json';
}

function compareGames(a, b) {
  const x = a.Name.toUpperCase();
  const y = b.Name.toUpperCase();
  if (x !== y) return x < y ? -1 : 1;
  return a.DatabaseID - b.DatabaseID;
}

async function main() {
  const platforms = new Map(); // platform -> oyunlar
  const alternates = new Map(); // DatabaseID -> Set(alternatif adlar)

  for await (const { type, xml } of readRecords(INPUT)) {
    const id = databaseId(xml);
    if (type === 'Game') {
      const platform = field(xml, 'Platform');
      const name = field(xml, 'Name');
      if (!platform || !name) throw new Error(`Name veya Platform eksik, DatabaseID: ${id}`);
      if (!platforms.has(platform)) platforms.set(platform, []);
      platforms.get(platform).push({
        DatabaseID: id,
        Name: name,
        AlternateName: [],
        ReleaseType: field(xml, 'ReleaseType'),
      });
    } else {
      const alternate = field(xml, 'AlternateName');
      if (!alternate) continue;
      if (!alternates.has(id)) alternates.set(id, new Set());
      alternates.get(id).add(alternate);
    }
  }
  if (platforms.size === 0) throw new Error('Hiç oyun bulunamadı.');

  // Yazmadan önce iki platformun aynı dosyaya düşmediğinden emin ol.
  const files = new Map();
  for (const platform of platforms.keys()) {
    const key = fileName(platform).toLowerCase();
    if (files.has(key)) throw new Error(`Dosya adı çakışması: ${files.get(key)} / ${platform}`);
    files.set(key, platform);
  }

  fs.mkdirSync(OUTPUT, { recursive: true });
  let gameCount = 0;
  let alternateCount = 0;
  for (const [platform, games] of platforms) {
    for (const game of games) {
      game.AlternateName = [...(alternates.get(game.DatabaseID) ?? [])];
      alternateCount += game.AlternateName.length;
    }
    games.sort(compareGames);
    gameCount += games.length;
    fs.writeFileSync(path.join(OUTPUT, fileName(platform)), JSON.stringify(games, null, 2) + '\n');
  }

  console.log(`${platforms.size} platform, ${gameCount} oyun, ${alternateCount} alternatif ad -> ${OUTPUT}`);

  const stale = fs.readdirSync(OUTPUT).filter((f) => f.endsWith('.json') && !files.has(f.toLowerCase()));
  if (stale.length) console.warn(`Kaynakta artık olmayan dosyalar (silinmedi): ${stale.join(', ')}`);
}

main().catch((error) => {
  console.error(error.code === 'ENOENT' ? `Dosya bulunamadı: ${error.path}` : error);
  process.exitCode = 1;
});
