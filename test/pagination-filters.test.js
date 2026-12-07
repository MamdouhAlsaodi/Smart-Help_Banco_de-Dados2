import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildListarQuery, chamadosService } from '../src/services/chamados.service.js';

test('buildListarQuery aplica critério secundário determinístico por id asc', () => {
  const query = buildListarQuery({ ordenarPor: 'status', ordem: 'asc', pagina: '2', limite: '15' });
  assert.deepEqual(query.orderBy, [{ status: 'asc' }, { id: 'asc' }]);
  assert.equal(query.skip, 15);
  assert.equal(query.take, 15);
  assert.equal(query.paginaAtual, 2);
});

test('buildListarQuery limita take a 100 e rejeita paginação inválida com status 400', () => {
  assert.equal(buildListarQuery({ limite: '500' }).take, 100);

  for (const invalido of [{ pagina: '0' }, { pagina: '-2' }, { pagina: 'abc' }, { limite: '0' }, { limite: '-5' }]) {
    assert.throws(
      () => buildListarQuery(invalido),
      (err) => err.status === 400
    );
  }
});

test('buildListarQuery aplica filtros de período e múltiplas tags', () => {
  const query = buildListarQuery({
    status: 'ABERTO',
    prioridade: 'ALTA',
    categoriaId: '2',
    autorId: '5',
    tags: 'vpn, rede',
    dataInicio: '2026-10-01',
    dataFim: '2026-10-31'
  });

  assert.equal(query.where.status, 'ABERTO');
  assert.equal(query.where.prioridade, 'ALTA');
  assert.equal(query.where.categoriaId, 2);
  assert.equal(query.where.autorId, 5);
  assert.deepEqual(query.where.tags, { some: { nome: { in: ['vpn', 'rede'] } } });
  assert.equal(query.where.criadoEm.gte.toISOString(), '2026-10-01T00:00:00.000Z');
  assert.equal(query.where.criadoEm.lte.toISOString(), '2026-10-31T23:59:59.999Z');
});

test('buildListarQuery rejeita enum inválido e datas de calendário impossíveis com status 400', () => {
  for (const filtros of [
    { status: 'INVENTADO' },
    { prioridade: 'URGENTE' },
    { dataInicio: '2026-02-30' },
    { dataFim: '2026-02-30T10:00:00Z' },
    { dataFim: '2026-13-01' },
    { dataInicio: 'nao-e-data' }
  ]) {
    assert.throws(
      () => buildListarQuery(filtros),
      (err) => err.status === 400
    );
  }
  assert.throws(
    () => buildListarQuery({ dataInicio: '2026-11-10', dataFim: '2026-11-01' }),
    (err) => err.status === 400
  );
});

test('listar mantém array por padrão e retorna metadados quando incluirMeta=true', async () => {
  const registros = [{ id: 1, titulo: 'Teste' }, { id: 2, titulo: 'Teste 2' }];
  const mockPrisma = {
    chamado: {
      async findMany() {
        return registros;
      },
      async count() {
        return 45;
      }
    }
  };

  const padrao = await chamadosService.listar({ pagina: '1', limite: '2' }, mockPrisma);
  assert.ok(Array.isArray(padrao));
  assert.equal(padrao.length, 2);

  const paginado = await chamadosService.listar({ pagina: '2', limite: '20', incluirMeta: 'true' }, mockPrisma);
  assert.deepEqual(paginado.itens, registros);
  assert.deepEqual(paginado.paginacao, {
    total: 45,
    pagina: 2,
    limite: 20,
    totalPaginas: 3,
    temProxima: true,
    temAnterior: true
  });
});
