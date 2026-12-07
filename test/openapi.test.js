import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';

process.env.DATABASE_URL = 'postgresql://synthetic:synthetic@127.0.0.1:1/synthetic?schema=public';
const { default: app } = await import('../src/app.js');

let server;
let base;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('GET /openapi.json retorna especificação OpenAPI 3.0.3 com rotas principais', async () => {
  const res = await fetch(`${base}/openapi.json`);
  assert.equal(res.status, 200);
  const spec = await res.json();
  assert.equal(spec.openapi, '3.0.3');
  assert.ok(spec.info?.title?.includes('SmartHelp'));
  assert.match(spec.info.description, /não há autenticação ou autorização/i);
  assert.ok(spec.paths['/api/chamados'].post.responses['500']);
  assert.equal(spec.paths['/api/chamados/{id}'].put.responses['409'], undefined);

  for (const rota of [
    '/health',
    '/api/estatisticas',
    '/api/chamados',
    '/api/chamados/{id}',
    '/api/chamados/{id}/resolver',
    '/api/busca',
    '/api/categorias',
    '/api/usuarios'
  ]) {
    assert.ok(spec.paths[rota], `rota ${rota} ausente do openapi.json`);
  }
});

test('GET /docs retorna interface HTML apontando para /openapi.json', async () => {
  const res = await fetch(`${base}/docs`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/html/i);
  const html = await res.text();
  assert.match(html, /\/openapi\.json/);
  assert.match(html, /swagger-ui/i);
});

test('GET /api/chamados rejeita filtros inválidos com HTTP 400', async () => {
  for (const query of ['status=INVALIDO', 'prioridade=INVALIDA', 'dataInicio=2026-02-30']) {
    const res = await fetch(`${base}/api/chamados?${query}`);
    assert.equal(res.status, 400, query);
  }
});

test('GET / referencia /docs e /openapi.json', async () => {
  const res = await fetch(`${base}/`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.documentacao, '/docs');
  assert.equal(body.openapi, '/openapi.json');
});
