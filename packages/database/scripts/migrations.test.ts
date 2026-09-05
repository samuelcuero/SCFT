import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadMigrations } from './migrations';

test('orders migrations numerically and computes stable checksums', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sctf-migrations-'));
  try {
    await writeFile(join(directory, 'V010__later.sql'), 'SELECT 10;');
    await writeFile(join(directory, 'V002__earlier.sql'), 'SELECT 2;');
    const migrations = await loadMigrations(directory);
    assert.deepEqual(migrations.map((migration) => migration.version), [2, 10]);
    assert.equal(migrations[0].checksum.length, 64);
    assert.equal(migrations[0].checksum, (await loadMigrations(directory))[0].checksum);
  } finally { await rm(directory, { recursive: true }); }
});

test('rejects duplicate numeric versions before applying SQL', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sctf-migrations-'));
  try {
    await writeFile(join(directory, 'V002__one.sql'), 'SELECT 1;');
    await writeFile(join(directory, 'V002__two.sql'), 'SELECT 2;');
    await assert.rejects(loadMigrations(directory), /Duplicate migration version V002/);
  } finally { await rm(directory, { recursive: true }); }
});
