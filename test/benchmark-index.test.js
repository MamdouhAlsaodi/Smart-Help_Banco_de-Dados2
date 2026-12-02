import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const schema = readFileSync('prisma/schema.prisma', 'utf8');
const migrationsRoot = 'prisma/migrations';
const compositeMigration = '20261023000000_add_status_criadoem_index';

test('Chamado schema declares the composite status and created-at index', () => {
  assert.match(schema, /@@index\(\[status, criadoEm\]\)/);
});

test('composite index migration follows the initial migration and matches Prisma name', () => {
  const directories = readdirSync(migrationsRoot).filter((entry) => /^\d{8,}/.test(entry)).sort();
  assert.ok(directories.includes(compositeMigration));
  assert.ok(directories.indexOf(compositeMigration) > directories.indexOf('20261008_initial'));
  const migrationPath = `${migrationsRoot}/${compositeMigration}/migration.sql`;
  assert.ok(existsSync(migrationPath), 'incremental composite-index migration missing');
  const migrationSql = readFileSync(migrationPath, 'utf8');
  assert.match(migrationSql, /CREATE INDEX "Chamado_status_criadoEm_idx"\s+ON "Chamado"\("status", "criadoEm"\);/);
});

test('existing Chamado indexes remain declared in schema and initial migration', () => {
  for (const field of ['autorId', 'categoriaId', 'status', 'criadoEm']) {
    assert.ok(schema.includes(`@@index([${field}])`), `schema index on ${field} missing`);
    assert.ok(readFileSync('prisma/migrations/20261008_initial/migration.sql', 'utf8').includes(`CREATE INDEX "Chamado_${field}_idx"`), `initial index on ${field} missing`);
  }
});
