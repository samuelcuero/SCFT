import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { compareMigrations, loadMigrations, type MigrationFile } from './migrations';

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

test('detects missing, extra, filename, and checksum migration drift', () => {
  const expected: MigrationFile[] = [
    { version: 1, filename: 'V001__base.sql', checksum: 'one', sql: '' },
    { version: 2, filename: 'V002__fleet.sql', checksum: 'two', sql: '' },
  ];
  assert.equal(compareMigrations(expected, [{ version: 1, filename: 'V001__base.sql', checksum: 'one' }]).status, 'missing');
  assert.equal(compareMigrations(expected, [...expected, { version: 3, filename: 'V003__future.sql', checksum: 'three' }]).status, 'extra');
  assert.equal(compareMigrations(expected, [{ version: 1, filename: 'V001__renamed.sql', checksum: 'one' }, expected[1]]).status, 'filename_mismatch');
  assert.equal(compareMigrations(expected, [{ ...expected[0], checksum: 'changed' }, expected[1]]).status, 'checksum_mismatch');
  assert.equal(compareMigrations(expected, expected).status, 'current');
});

test('rejects duplicate numeric versions before applying SQL', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'sctf-migrations-'));
  try {
    await writeFile(join(directory, 'V002__one.sql'), 'SELECT 1;');
    await writeFile(join(directory, 'V002__two.sql'), 'SELECT 2;');
    await assert.rejects(loadMigrations(directory), /Duplicate migration version V002/);
  } finally { await rm(directory, { recursive: true }); }
});
