import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTickets, queryTicketAnalytics } from '../src/services/analytics.service.js';

const enabled = process.env.SMARTHELP_DASHBOARD_DB_TEST === '1';

test('PostgreSQL dashboard agrees with existing UTC reducer on boundary data', { skip: !enabled }, async () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(url.hostname, 'localhost', 'dedicated local PostgreSQL required');
  assert.equal(url.pathname, '/smarthelp_dashboard_test', 'dedicated test database required');
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  const now = new Date('2026-11-09T23:59:59Z');
  const rollback = new Error('ROLLBACK_SYNTHETIC_DASHBOARD_TEST');
  try {
    await assert.rejects(prisma.$transaction(async (tx) => {
      const [{ db }] = await tx.$queryRaw`SELECT current_database() AS db`;
      assert.equal(db, 'smarthelp_dashboard_test');
      assert.equal(await tx.chamado.count(), 0, 'test database must be empty');
      assert.deepEqual(await queryTicketAnalytics(tx, now), summarizeTickets([], now));
      const author = await tx.usuario.create({ data: { nome: 'Synthetic', email: 'synthetic@example.invalid' } });
      const category = await tx.categoria.create({ data: { nome: 'Synthetic' } });
      const rows = [
        ['ABERTO', 'ALTA', '2026-10-26T23:59:59.999Z'],
        ['EM_ATENDIMENTO', 'MEDIA', '2026-10-27T00:00:00.000Z'],
        ['RESOLVIDO', 'BAIXA', '2026-11-09T23:59:59.999Z'],
        ['FECHADO', 'ALTA', '2026-11-10T00:00:00.000Z'],
        ['ABERTO', 'MEDIA', '2027-01-01T00:00:00.000Z'],
      ].map(([status, prioridade, date]) => ({ status, prioridade, criadoEm: new Date(date) }));
      for (const row of rows) await tx.chamado.create({ data: { ...row, titulo: 'Synthetic', descricao: 'Synthetic', autorId: author.id, categoriaId: category.id } });
      assert.deepEqual(await queryTicketAnalytics(tx, now), summarizeTickets(rows, now));
      throw rollback;
    }), (error) => error === rollback);
    assert.equal(await prisma.chamado.count(), 0, 'synthetic inserts must roll back');
  } finally {
    await prisma.$disconnect();
  }
});
