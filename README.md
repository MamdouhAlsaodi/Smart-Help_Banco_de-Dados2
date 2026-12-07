# SmartHelp — Banco de Dados II

MVP de backend para um **Sistema de Helpdesk**, desenvolvido com foco em modelagem relacional, conteinerização, ORM e recuperação eficiente de informações.

## Stack

- Node.js 22–24
- PostgreSQL 16
- Docker / Docker Compose
- Prisma ORM
- Express
- Full-Text Search nativo do PostgreSQL (recurso adicional)

## Objetivo

Registrar chamados de suporte com usuários, categorias, prioridades, tags e soluções, permitindo consultar e recuperar chamados antigos de forma rápida.

## Estado e execução

**Implementado:** Compose PostgreSQL/pgAdmin, modelo Prisma/DER, quatro migrations (schema inicial, índice GIN de Full-Text Search, status `FECHADO` e índice composto de status/data), API CRUD e busca, demonstração CLI (`src/demo.js`) e painel. `GET /api/estatisticas` calcula os agregados do dashboard no PostgreSQL. O seeder `src/seed.js` contém implementação; não foi auditado para segurança neste documento, portanto não presuma que seja seguro nem o execute sem revisão. As evidências e limitações da evolução do dashboard estão em [docs/DASHBOARD-EVOLUCAO.md](docs/DASHBOARD-EVOLUCAO.md). A cadeia de migrations e os testes de dashboard foram exercitados em CI/bancos descartáveis; isso não substitui validação no ambiente de cada integrante.

**Segurança e ambiente:** não coloque senhas no Git. `.env` é local e ignorado. Use exclusivamente um banco local descartável e dados sintéticos para os comandos abaixo; não aponte para banco de desenvolvimento compartilhado, demonstração ou produção. Nunca use dados pessoais ou credenciais reais.

**Pré-requisitos:** Node.js 22–24, npm, Docker Engine e Docker Compose v2 com daemon acessível. Prepare `.env` a partir do exemplo e configure credenciais descartáveis, exclusivas para o ambiente local e `DATABASE_URL` correspondente. Não compartilhe nem registre esses valores.

```bash
[ -e .env ] || cp .env.example .env
# Configure credenciais descartáveis e DATABASE_URL para o banco local de teste.
docker compose up -d
docker compose ps                  # confira postgres saudável e pgadmin ativo
npm ci
npm run prisma:generate
npm run db:migrate                 # altera somente o schema do banco descartável configurado
npm test                           # testes automatizados; alguns testes de banco são opcionais
npm start
```

A API usa a porta `PORT` configurada no `.env`. Para inspeção manual, PostgreSQL fica em `localhost:5432` e pgAdmin em `http://localhost:5050` (portas ajustáveis). No pgAdmin, o host do serviço Compose é `postgres`, porta `5432`; use o banco e as credenciais descartáveis configuradas. As tabelas incluem `Usuario`, `Categoria`, `Chamado`, `Solucao`, `Tag`, `_ChamadoToTag` e `_prisma_migrations`; índices relevantes incluem `Chamado_fts_idx` e `Chamado_status_criadoEm_idx`. Não foi feita inspeção manual neste host.

Com a API em execução e dados **sintéticos** no banco descartável, as rotas de busca e estatísticas podem ser consultadas, por exemplo:

```bash
curl --get 'http://localhost:3000/api/busca' --data-urlencode 'q=senha esquecida' --data-urlencode 'limite=5'
curl 'http://localhost:3000/api/estatisticas'
```

`docker compose down` encerra os serviços preservando volumes. **Não** execute `down -v` sobre qualquer banco cujos dados queira conservar: esse comando elimina volumes. A remoção/recriação de volumes nos workflows ocorre exclusivamente em projetos efêmeros com dados sintéticos.

Sem banco operacional, `GET /health` responde **503** e não simula registros. Se o Docker local não estiver acessível, o procedimento acima não está validado neste computador; não trate o CI como substituto do teste cruzado.

## Rotas atuais

- `GET /health`
- `GET /api/chamados` — filtros opcionais `status`, `prioridade`, `categoriaId`, `autorId`, `tag`/`tags`, `dataInicio`/`dataFim`; paginação `pagina`/`limite` (máx. 100), ordenação determinística e metadados opcionais com `incluirMeta=true`.
- `GET /api/chamados/:id`
- `POST /api/chamados`
- `PUT /api/chamados/:id` — edição de `titulo`, `descricao`, `prioridade`, `categoriaId` e `status` (`ABERTO`, `EM_ATENDIMENTO`, `RESOLVIDO`, `FECHADO`); a reabertura preserva a solução já registrada
- `PATCH /api/chamados/:id/resolver`
- `GET /api/busca?q=...`
- `GET /api/estatisticas` — totais, contagens por status/prioridade e série diária de 14 dias, agregados no PostgreSQL
- `GET /api/categorias`
- `GET /api/usuarios`
- `GET /docs` e `GET /openapi.json` — Swagger UI e especificação OpenAPI 3.0.3.

## Painel e demonstração de integração

Com a API e um banco descartável contendo dados sintéticos em execução, acesse `/painel/`. O painel permite alterar prioridade/status, registrar solução e reabrir chamados preservando a solução existente. Mantém uma solução por chamado, sem histórico de versões. A página `/painel/integracao.html` simula sistema externo: cada clique envia `POST /api/chamados` e cria registro no banco configurado. Requer pelo menos um usuário e uma categoria e usa o primeiro de cada lista. As evidências e limitações das verificações estão em [docs/DASHBOARD-EVOLUCAO.md](docs/DASHBOARD-EVOLUCAO.md).

A API e o painel são protótipos acadêmicos, sem autenticação nem autorização de aplicação; as operações POST, PUT e PATCH não têm proteção de acesso. Não os exponha publicamente nem utilize dados sensíveis. Para criar chamados, o usuário de banco da API precisa da permissão de inserção apropriada; o aplicativo não cria privilégios automaticamente. Uma integração real precisa implementar autenticação, controle de acesso, validação e tratamento de falhas.

## Documentação

- [Escopo da entrega acadêmica](docs/PLANO-EVOLUCAO-2026-12.md) — resumo do que foi desenvolvido e seus limites.
- [Evolução integrada](docs/EVOLUCAO.md) — mudanças, evidências e limites.
- [Evolução do dashboard](docs/DASHBOARD-EVOLUCAO.md) — implementação, comparação e teste PostgreSQL.
- [Benchmark de evolução](docs/BENCHMARK-EVOLUCAO.md) — escopo e limites das consultas de diagnóstico.
- [Índice de listagem](docs/INDICE-LISTAGEM.md) — método e resultados do índice composto.
- [Resultados do índice (JSON)](docs/INDICE-LISTAGEM-RESULTADOS.json).
- [DER](docs/DER.md) — modelo entidade-relacionamento implementado no Prisma.
- [Arquitetura](docs/ARQUITETURA.md) — persistência, migrations, FTS e limites de validação.
- [Desempenho FTS](docs/DESEMPENHO-FTS.md) — medidas da busca sobre chamados sintéticos.
- [Demonstração](docs/DEMONSTRACAO.md) — roteiro da apresentação final.
- `IA_LOG.md` — registro do uso da IA como copiloto técnico.
- `requests.http` — exemplos de chamadas da API.
