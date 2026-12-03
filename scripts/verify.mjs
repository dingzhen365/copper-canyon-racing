import { spawn, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, `${command} ${args.join(' ')} must succeed`);
}
function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(path) : path.endsWith('.js') ? [path] : [];
  });
}
function jpegDimensions(buffer) {
  assert.equal(buffer.readUInt16BE(0), 0xffd8, 'real JPEG header');
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset++] !== 0xff) continue;
    const marker = buffer[offset++];
    const length = buffer.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      return { height: buffer.readUInt16BE(offset + 3), width: buffer.readUInt16BE(offset + 5) };
    }
    offset += length;
  }
  throw new Error('No JPEG frame dimensions');
}

for (const path of sourceFiles('game')) run('node', ['--check', path]);
run('npm', ['test']);
const server = spawn('node', ['serve.ts'], { stdio: 'inherit' });
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      const response = await fetch('http://localhost:8080/');
      if (response.ok) { ready = true; break; }
    } catch {}
    if (server.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(ready, 'localhost server must start; this environment must permit local port binding');
  run('node', ['scripts/browser-qa.mjs']);
  const names = readdirSync('screenshots').sort();
  assert.deepEqual(names, ['1-start.jpg', '2-race.jpg', '3-drift.jpg', '4-finish.jpg']);
  const images = names.map(name => {
    const path = join('screenshots', name);
    const bytes = statSync(path).size;
    const dimensions = jpegDimensions(readFileSync(path));
    assert.ok(bytes <= 262144);
    assert.deepEqual(dimensions, { width: 1280, height: 720 });
    return { name, bytes, ...dimensions };
  });
  mkdirSync('out', { recursive: true });
  const env = { ...process.env, MAKEFUN_OUTPUT_DIR: 'out' };
  run('node', ['main.ts'], { env });
  const first = readFileSync('out/dossier.json');
  run('node', ['main.ts'], { env });
  const second = readFileSync('out/dossier.json');
  assert.ok(first.equals(second), 'two dossier builds are byte identical');
  const sha256 = createHash('sha256').update(second).digest('hex');
  const report = { images, dossier: { bytes: second.length, sha256, identical: true } };
  mkdirSync('artifacts', { recursive: true });
  writeFileSync('artifacts/handoff-results.json', JSON.stringify(report, null, 2));
  console.log('Handoff PASS:', JSON.stringify(report));
} finally {
  server.kill('SIGTERM');
}
