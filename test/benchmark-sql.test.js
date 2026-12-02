import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { generateBenchmarkSql } from '../scripts/benchmark/sql.js';

const generatorPath = fileURLToPath(new URL('../scripts/benchmark/sql.js', import.meta.url));

test('generated benchmark contains the documented fixed query cases', () => {
  const sql = generateBenchmarkSql();

  assert.match(sql, /^BEGIN READ ONLY;/);
  assert.equal((sql.match(/EXPLAIN \(ANALYZE, BUFFERS, FORMAT JSON\)/g) ?? []).length, 3);
  assert.match(sql, /FROM "Chamado"/);
  assert.match(sql, /ORDER BY "criadoEm" DESC/);
  assert.match(sql, /GROUP BY "status"/);
  assert.match(sql, /COMMIT;\s*$/);
  assert.match(sql, /Isolated base-table microbenchmark only/);
  assert.match(sql, /excludes relation loading\/assembly and network\/request overhead/);
  assert.match(sql, /Non-equivalent exploratory dashboard candidate/);
  assert.match(sql, /Do not interpret its runtime as a speedup/);
});

test('benchmark SQL has no caller-controlled interpolation surface', () => {
  assert.equal(generateBenchmarkSql(), generateBenchmarkSql());
});

test('CLI rejects invalid arguments without emitting SQL', () => {
  const result = spawnSync(process.execPath, [generatorPath, '--invalid'], { encoding: 'utf8' });

  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /accepts no arguments/);
});
