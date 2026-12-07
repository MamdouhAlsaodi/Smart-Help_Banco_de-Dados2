import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeTickets, queryTicketAnalytics } from '../src/services/analytics.service.js';

test('database analytics returns the all-time totals and fourteen UTC buckets', async () => {
  const now = new Date('2026-11-09T18:00:00Z');
  let statement;
  let parameters;
  const database = {
    async $queryRaw(strings, ...values) {
      statement = strings.join('?');
      parameters = values;
      return [{
        total: '4',
        status: { ABERTO: '1', FECHADO: '1' },
        prioridades: { ALTA: '2' },
        dias: { '2026-11-08': '1', '2026-11-09': '2' }
      }];
    }
  };

  const result = await queryTicketAnalytics(database, now);

  assert.deepEqual(result, {
    total: 4,
    status: { ABERTO: 1, EM_ATENDIMENTO: 0, RESOLVIDO: 0, FECHADO: 1 },
    prioridades: { BAIXA: 0, MEDIA: 0, ALTA: 2 },
    serie: Array.from({ length: 14 }, (_, index) => {
      const date = new Date(Date.UTC(2026, 9, 27 + index)).toISOString().slice(0, 10);
      return { data: date, total: ({ '2026-11-08': 1, '2026-11-09': 2 })[date] ?? 0 };
    })
  });
  assert.deepEqual(parameters, ['2026-10-27', '2026-11-09']);
  assert.match(statement, /FROM "Chamado"/);
  assert.match(statement, /"criadoEm"/);
});

test('database analytics preserves the response shape when the table is empty', async () => {
  const database = {
    async $queryRaw() {
      return [{ total: '0', status: {}, prioridades: {}, dias: {} }];
    }
  };

  const result = await queryTicketAnalytics(database, new Date('2026-11-09T12:00:00Z'));

  assert.equal(result.total, 0);
  assert.deepEqual(result.status, { ABERTO: 0, EM_ATENDIMENTO: 0, RESOLVIDO: 0, FECHADO: 0 });
  assert.deepEqual(result.prioridades, { BAIXA: 0, MEDIA: 0, ALTA: 0 });
  assert.equal(result.serie.length, 14);
  assert.ok(result.serie.every(({ total }) => total === 0));
});

test('database analytics agrees with the existing summary for UTC edges and out-of-range records', async () => {
  const rows = [
    { status: 'ABERTO', prioridade: 'ALTA', criadoEm: new Date('2026-10-26T23:59:59.999Z') },
    { status: 'EM_ATENDIMENTO', prioridade: 'MEDIA', criadoEm: new Date('2026-10-27T00:00:00.000Z') },
    { status: 'RESOLVIDO', prioridade: 'BAIXA', criadoEm: new Date('2026-11-09T23:59:59.999Z') },
    { status: 'FECHADO', prioridade: 'ALTA', criadoEm: new Date('2026-11-10T00:00:00.000Z') },
    { status: 'ABERTO', prioridade: 'MEDIA', criadoEm: new Date('2027-01-01T00:00:00.000Z') }
  ];
  const expected = summarizeTickets(rows, new Date('2026-11-09T23:59:59Z'));
  const database = {
    async $queryRaw() {
      return [{
        total: String(rows.length),
        status: { ABERTO: '2', EM_ATENDIMENTO: '1', RESOLVIDO: '1', FECHADO: '1' },
        prioridades: { BAIXA: '1', MEDIA: '2', ALTA: '2' },
        dias: { '2026-10-27': '1', '2026-11-09': '1' }
      }];
    }
  };

  assert.deepEqual(await queryTicketAnalytics(database, new Date('2026-11-09T23:59:59Z')), expected);
});
