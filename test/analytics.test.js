import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStatisticsFromAggregates,
  getEstatisticas,
  summarizeTickets
} from '../src/services/analytics.service.js';

test('statistics aggregate every row and preserve zero-valued categories', () => {
  const rows = [
    { status: 'ABERTO', prioridade: 'ALTA', criadoEm: new Date('2026-11-08T12:00:00Z') },
    { status: 'FECHADO', prioridade: 'MEDIA', criadoEm: new Date('2026-11-09T12:00:00Z') }
  ];
  const s = summarizeTickets(rows, new Date('2026-11-09T18:00:00Z'), 3);
  assert.equal(s.total, 2);
  assert.equal(s.status.ABERTO, 1);
  assert.equal(s.status.EM_ATENDIMENTO, 0);
  assert.equal(s.prioridades.ALTA, 1);
  assert.deepEqual(s.serie.map(x => x.total), [0, 1, 1]);
});

test('buildStatisticsFromAggregates matches summarizeTickets contract with zero-valued entries', () => {
  const now = new Date('2026-11-09T18:00:00Z');
  const rows = [
    { status: 'ABERTO', prioridade: 'ALTA', criadoEm: new Date('2026-11-08T12:00:00Z') },
    { status: 'FECHADO', prioridade: 'MEDIA', criadoEm: new Date('2026-11-09T12:00:00Z') }
  ];
  const expected = summarizeTickets(rows, now, 3);

  const actual = buildStatisticsFromAggregates({
    statusRows: [
      { status: 'ABERTO', _count: { _all: 1 } },
      { status: 'FECHADO', _count: { _all: 1 } }
    ],
    prioridadeRows: [
      { prioridade: 'ALTA', _count: { _all: 1 } },
      { prioridade: 'MEDIA', _count: { _all: 1 } }
    ],
    serieRows: [
      { data: '2026-11-08', total: 1 },
      { data: '2026-11-09', total: 1 }
    ],
    now,
    days: 3
  });

  assert.deepEqual(actual, expected);
});

test('getEstatisticas aggregates in PostgreSQL without calling findMany', async () => {
  const now = new Date('2026-11-09T18:00:00Z');
  const groupByCalls = [];
  let rawQueryText = '';
  let rawValues = [];

  const mockPrisma = {
    chamado: {
      findMany() {
        throw new Error('findMany não deve ser chamado na agregação nativa');
      },
      async groupBy(args) {
        groupByCalls.push(args.by);
        if (args.by[0] === 'status') {
          return [{ status: 'ABERTO', _count: { _all: 3 } }];
        }
        return [{ prioridade: 'ALTA', _count: { _all: 2 } }, { prioridade: 'BAIXA', _count: { _all: 1 } }];
      }
    },
    async $queryRaw(strings, ...values) {
      rawQueryText = strings.join('?');
      rawValues = values;
      return [{ data: '2026-11-09', total: 3 }];
    }
  };

  const result = await getEstatisticas(mockPrisma, now, 3);

  assert.deepEqual(groupByCalls, [['status'], ['prioridade']]);
  assert.match(rawQueryText, /DATE_TRUNC\('day'/i);
  assert.match(rawQueryText, /GROUP BY 1/i);
  assert.equal(rawValues[0].toISOString(), '2026-11-07T00:00:00.000Z');
  assert.equal(rawValues[1].toISOString(), '2026-11-10T00:00:00.000Z');
  assert.equal(result.total, 3);
  assert.equal(result.status.ABERTO, 3);
  assert.equal(result.status.RESOLVIDO, 0);
  assert.equal(result.prioridades.ALTA, 2);
  assert.equal(result.prioridades.BAIXA, 1);
  assert.deepEqual(result.serie, [
    { data: '2026-11-07', total: 0 },
    { data: '2026-11-08', total: 0 },
    { data: '2026-11-09', total: 3 }
  ]);
});
