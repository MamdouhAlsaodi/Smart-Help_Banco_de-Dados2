import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStatisticsFromAggregates,
  summarizeTickets
} from '../src/services/analytics.service.js';

test('statistics summarize ticket rows using UTC days and zero-valued categories', () => {
  const rows = [
    { status: 'ABERTO', prioridade: 'ALTA', criadoEm: new Date('2026-11-08T12:00:00Z') },
    { status: 'FECHADO', prioridade: 'MEDIA', criadoEm: new Date('2026-11-09T12:00:00Z') }
  ];
  const result = summarizeTickets(rows, new Date('2026-11-09T18:00:00Z'), 3);
  assert.equal(result.total, 2);
  assert.equal(result.status.ABERTO, 1);
  assert.equal(result.status.EM_ATENDIMENTO, 0);
  assert.equal(result.prioridades.ALTA, 1);
  assert.deepEqual(result.serie.map((day) => day.total), [0, 1, 1]);
});

test('buildStatisticsFromAggregates preserves the valid aggregate-to-response contract', () => {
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
