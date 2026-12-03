export function summarizeTickets(rows, now = new Date(), days = 14) {
  const status = { ABERTO: 0, EM_ATENDIMENTO: 0, RESOLVIDO: 0, FECHADO: 0 };
  const prioridades = { BAIXA: 0, MEDIA: 0, ALTA: 0 };
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const serie = Array.from({ length: days }, (_, i) => ({ data: new Date(today - (days - 1 - i) * 86400000).toISOString().slice(0, 10), total: 0 }));
  const byDay = new Map(serie.map(d => [d.data, d]));
  for (const row of rows) {
    if (Object.hasOwn(status, row.status)) status[row.status]++;
    if (Object.hasOwn(prioridades, row.prioridade)) prioridades[row.prioridade]++;
    const date = new Date(row.criadoEm);
    if (!Number.isNaN(date.valueOf())) { const bucket = byDay.get(date.toISOString().slice(0, 10)); if (bucket) bucket.total++; }
  }
  return { total: rows.length, status, prioridades, serie };
}

export async function queryTicketAnalytics(prisma, now = new Date(), days = 14) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const firstDay = new Date(today - (days - 1) * 86400000).toISOString().slice(0, 10);
  const lastDay = new Date(today).toISOString().slice(0, 10);
  const [aggregates] = await prisma.$queryRaw`\
    WITH status_counts AS (
      SELECT "status"::text AS key, COUNT(*)::text AS amount
      FROM "Chamado" GROUP BY "status"
    ), priority_counts AS (
      SELECT "prioridade"::text AS key, COUNT(*)::text AS amount
      FROM "Chamado" GROUP BY "prioridade"
    ), daily_counts AS (
      SELECT to_char(calendar.day, 'YYYY-MM-DD') AS key, COUNT(chamado.id)::text AS amount
      FROM generate_series(${firstDay}::date::timestamp, ${lastDay}::date::timestamp, interval '1 day') AS calendar(day)
      LEFT JOIN "Chamado" AS chamado
        ON chamado."criadoEm" >= calendar.day
       AND chamado."criadoEm" < calendar.day + interval '1 day'
      GROUP BY calendar.day
    )
    SELECT
      (SELECT COUNT(*)::text FROM "Chamado") AS total,
      (SELECT COALESCE(jsonb_object_agg(key, amount), '{}'::jsonb) FROM status_counts) AS status,
      (SELECT COALESCE(jsonb_object_agg(key, amount), '{}'::jsonb) FROM priority_counts) AS prioridades,
      (SELECT COALESCE(jsonb_object_agg(key, amount), '{}'::jsonb) FROM daily_counts) AS dias`;

  const status = { ABERTO: 0, EM_ATENDIMENTO: 0, RESOLVIDO: 0, FECHADO: 0 };
  const prioridades = { BAIXA: 0, MEDIA: 0, ALTA: 0 };
  for (const key of Object.keys(status)) status[key] = Number(aggregates.status[key] ?? 0);
  for (const key of Object.keys(prioridades)) prioridades[key] = Number(aggregates.prioridades[key] ?? 0);
  const serie = Array.from({ length: days }, (_, index) => {
    const data = new Date(today - (days - 1 - index) * 86400000).toISOString().slice(0, 10);
    return { data, total: Number(aggregates.dias[data] ?? 0) };
  });

  return { total: Number(aggregates.total), status, prioridades, serie };
}
