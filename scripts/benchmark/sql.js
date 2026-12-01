const sql = `BEGIN READ ONLY;
-- Offline-generated benchmark queries; execution is coordinator-controlled.

-- Isolated base-table microbenchmark only; not the complete Prisma/API endpoint.
-- Deliberately excludes relation loading/assembly and network/request overhead.
-- Fixed status filter, createdEm ordering, and bounded page.
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT "id", "titulo", "status", "prioridade", "categoriaId", "autorId", "criadoEm", "atualizadoEm"
FROM "Chamado"
WHERE "status" = 'ABERTO'
ORDER BY "criadoEm" DESC
LIMIT 20 OFFSET 0;

-- Existing dashboard input: all rows and columns summarized by summarizeTickets().
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT "status", "prioridade", "criadoEm"
FROM "Chamado";

-- Non-equivalent exploratory dashboard candidate; not a before/after comparator.
-- Do not interpret its runtime as a speedup over the existing dashboard.
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT "status", "prioridade", COUNT(*) AS total
FROM "Chamado"
GROUP BY "status", "prioridade";

COMMIT;
`;

export function generateBenchmarkSql() {
  return sql;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  if (process.argv.length !== 2) {
    console.error('This generator accepts no arguments.');
    process.exitCode = 2;
  } else {
    process.stdout.write(generateBenchmarkSql());
  }
}
