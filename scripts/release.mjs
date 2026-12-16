#!/usr/bin/env node

/**
 * Package the production Vite build (dist/) into releases/slate-<version>.zip.
 * Uses a self-contained STORE-method ZIP writer with CRC32 and no dependencies.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const RELEASES_DIR = path.join(ROOT, 'releases');

function buildCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = buildCrcTable();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16LE(buf, offset, value) {
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >>> 8) & 0xff;
}

function writeU32LE(buf, offset, value) {
  buf[offset] = value & 0xff;
  buf[offset + 1] = (value >>> 8) & 0xff;
  buf[offset + 2] = (value >>> 16) & 0xff;
  buf[offset + 3] = (value >>> 24) & 0xff;
}

function toDosDateTime(date) {
  const year = Math.max(1980, date.getUTCFullYear());
  const dosTime =
    ((date.getUTCHours() & 0x1f) << 11) |
    ((date.getUTCMinutes() & 0x3f) << 5) |
    ((date.getUTCSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getUTCMonth() + 1) & 0x0f) << 5) |
    (date.getUTCDate() & 0x1f);
  return { dosTime, dosDate };
}

function collectFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  );
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      const stat = fs.statSync(fullPath);
      files.push({
        name: relPath,
        data: fs.readFileSync(fullPath),
        mtime: stat.mtime,
      });
    }
  }

  return files;
}

function buildZip(files) {
  const localChunks = [];
  const centralChunks = [];
  const encoder = new TextEncoder();
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const data = file.data;
    const crc = crc32(data);
    const { dosTime, dosDate } = toDosDateTime(file.mtime);

    const local = new Uint8Array(30 + nameBytes.length);
    writeU32LE(local, 0, 0x04034b50);
    writeU16LE(local, 4, 20);
    writeU16LE(local, 6, 0x0800);
    writeU16LE(local, 8, 0);
    writeU16LE(local, 10, dosTime);
    writeU16LE(local, 12, dosDate);
    writeU32LE(local, 14, crc);
    writeU32LE(local, 18, data.length);
    writeU32LE(local, 22, data.length);
    writeU16LE(local, 26, nameBytes.length);
    writeU16LE(local, 28, 0);
    local.set(nameBytes, 30);
    localChunks.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    writeU32LE(central, 0, 0x02014b50);
    writeU16LE(central, 4, 20);
    writeU16LE(central, 6, 20);
    writeU16LE(central, 8, 0x0800);
    writeU16LE(central, 10, 0);
    writeU16LE(central, 12, dosTime);
    writeU16LE(central, 14, dosDate);
    writeU32LE(central, 16, crc);
    writeU32LE(central, 20, data.length);
    writeU32LE(central, 24, data.length);
    writeU16LE(central, 28, nameBytes.length);
    writeU16LE(central, 30, 0);
    writeU16LE(central, 32, 0);
    writeU16LE(central, 34, 0);
    writeU16LE(central, 36, 0);
    writeU32LE(central, 38, 0);
    writeU32LE(central, 42, offset);
    central.set(nameBytes, 46);
    centralChunks.push(central);

    offset += local.length + data.length;
  }

  const centralStart = offset;
  const centralSize = centralChunks.reduce((sum, chunk) => sum + chunk.length, 0);

  const end = new Uint8Array(22);
  writeU32LE(end, 0, 0x06054b50);
  writeU16LE(end, 4, 0);
  writeU16LE(end, 6, 0);
  writeU16LE(end, 8, files.length);
  writeU16LE(end, 10, files.length);
  writeU32LE(end, 12, centralSize);
  writeU32LE(end, 16, centralStart);
  writeU16LE(end, 20, 0);

  return Buffer.concat([...localChunks, ...centralChunks, end]);
}

function main() {
  const pkgPath = path.join(ROOT, 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const version = String(pkg.version || '0.0.0').trim();

  if (!fs.existsSync(DIST_DIR) || !fs.statSync(DIST_DIR).isDirectory()) {
    console.error('Missing dist/ directory. Run "npm run build" first.');
    process.exit(1);
  }

  const files = collectFiles(DIST_DIR);
  if (files.length === 0) {
    console.error('dist/ directory is empty. Run "npm run build" first.');
    process.exit(1);
  }

  fs.mkdirSync(RELEASES_DIR, { recursive: true });
  const archiveName = `slate-${version}.zip`;
  const archivePath = path.join(RELEASES_DIR, archiveName);
  const zipBuffer = buildZip(files);
  fs.writeFileSync(archivePath, zipBuffer);

  const sizeKb = (zipBuffer.length / 1024).toFixed(1);
  console.log(`Created releases/${archiveName} (${files.length} files, ${sizeKb} KB)`);
}

main();
