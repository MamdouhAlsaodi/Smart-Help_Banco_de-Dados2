import express from 'express';
import { chamadosRouter } from './routes/chamados.routes.js';
import { searchRouter } from './routes/search.routes.js';
import prisma from './lib/prisma.js';
import { queryTicketAnalytics } from './services/analytics.service.js';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

export const app = express();

// Middlewares essenciais
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Painel de apresentação e agregados reais; as rotas de API permanecem intactas.
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
app.use('/painel', express.static(publicDir));
app.get('/api/estatisticas', async (_req, res, next) => {
  try {
    res.json(await queryTicketAnalytics(prisma));
  } catch (error) { next(error); }
});

// Documentação interativa OpenAPI 3.0 (/docs e /openapi.json)
const openApiPath = fileURLToPath(new URL('../docs/openapi.json', import.meta.url));
app.get('/openapi.json', (_req, res, next) => {
  try {
    const spec = JSON.parse(fs.readFileSync(openApiPath, 'utf8'));
    res.json(spec);
  } catch (error) { next(error); }
});
app.get('/docs', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SmartHelp API — Documentação Interativa</title>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    window.onload = () => {
      if (window.SwaggerUIBundle) {
        window.SwaggerUIBundle({ url: '/openapi.json', dom_id: '#swagger-ui' });
      } else {
        document.getElementById('swagger-ui').innerHTML = '<p>Especificação disponível em <a href="/openapi.json">/openapi.json</a>.</p>';
      }
    };
  </script>
</body>
</html>`);
});

// Rota raiz informativa
app.get('/', (req, res) => {
  res.json({
    projeto: 'SmartHelp — Banco de Dados II',
    status: 'online',
    versao: '1.1.0',
    documentacao: '/docs',
    openapi: '/openapi.json',
    endpoints: [
      'GET /health',
      'GET /docs',
      'GET /openapi.json',
      'GET /api/estatisticas',
      'GET /api/chamados',
      'GET /api/chamados/:id',
      'POST /api/chamados',
      'PUT /api/chamados/:id',
      'PATCH /api/chamados/:id/resolver',
      'GET /api/busca?q=...&limite=5',
      'GET /api/categorias',
      'GET /api/usuarios'
    ]
  });
});

// Rota de Healthcheck da aplicação
app.get('/health', async (req, res) => {
  let dbStatus = 'pendente';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'conectado';
  } catch {
    dbStatus = 'desconectado';
  }

  res.status(dbStatus === 'conectado' ? 200 : 503).json({
    status: dbStatus === 'conectado' ? 'ok' : 'indisponível',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    banco: dbStatus
  });
});

// Rotas da API
app.use('/api/chamados', chamadosRouter);
app.use('/api/busca', searchRouter);

// Rotas auxiliares para categorias e usuários
app.get('/api/categorias', async (req, res, next) => {
  try {
    const categorias = await prisma.categoria.findMany({
      orderBy: { nome: 'asc' },
      include: { _count: { select: { chamados: true } } }
    });
    res.json(categorias);
  } catch (error) {
    next(error);
  }
});

app.get('/api/usuarios', async (req, res, next) => {
  try {
    const usuarios = await prisma.usuario.findMany({
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true, email: true, cargo: true }
    });
    res.json(usuarios);
  } catch (error) {
    next(error);
  }
});

// Middleware 404 para rotas inexistentes
app.use((req, res) => {
  res.status(404).json({
    erro: 'Rota não encontrada',
    caminho: req.originalUrl,
    metodo: req.method
  });
});

// Middleware centralizado de tratamento de erros
app.use((err, req, res, _next) => {
  const databaseUnavailable = err.name === 'PrismaClientInitializationError'
    || ['P1001', 'P1002', 'P1017'].includes(err.code);
  const status = databaseUnavailable ? 503
    : [400, 404, 409, 503].includes(err.status) ? err.status : 500;
  console.error('[Erro na requisição]:', status);
  res.status(status).json({
    erro: status === 503 ? 'Banco de dados indisponível'
      : status === 500 ? 'Erro interno no servidor' : err.message
  });
});

export default app;
