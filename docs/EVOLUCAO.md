# Evolução do Projeto — SmartHelp (Entrega 2)

Este documento registra as melhorias implementadas sobre a base do SmartHelp, detalhando contexto, alterações, testes realizados e limitações observadas.

---

## 1. Agregação nativa no PostgreSQL para `/api/estatisticas`

- **Título e responsável real:** Agregação nativa no PostgreSQL para estatísticas do painel — Eberson Carneiro (`@Mudoviskyy`)
- **Contexto/problema observado:** A rota `GET /api/estatisticas` lia todas as linhas da tabela `Chamado` (`prisma.chamado.findMany`) e agregava totais e série diária em JavaScript na memória do Node.js.
- **Por que a mudança foi necessária:** Transferir todos os registros da tabela para o backend aumenta o consumo de rede, memória e CPU proporcionalmente ao crescimento da base ($O(N)$), quando o próprio PostgreSQL pode retornar apenas os totais agregados ($O(1)$ na aplicação).
- **Alteração e arquivos/PR:**
  - `src/services/analytics.service.js`: implementadas `buildEmptySeries`, `buildStatisticsFromAggregates` e `getEstatisticas` executando `groupBy` por `status`, `groupBy` por `prioridade` e `$queryRaw` com `DATE_TRUNC('day', "criadoEm")` e `COUNT(*)` via `Promise.all`.
  - `src/app.js`: rota `GET /api/estatisticas` atualizada para chamar `getEstatisticas()`.
  - `test/analytics.test.js`: testes unitários de equivalência de contrato e verificação de que `findMany` não é utilizado.
- **Como testar (ambiente, dados e comandos):** `npm test` (executa `test/analytics.test.js` offline com mock do Prisma Client) e, com Docker/PostgreSQL ativo, `GET /api/estatisticas`.
- **Resultado antes/depois medido, se aplicável:** `npm test` validou equivalência exata de contrato com 3/3 testes em `test/analytics.test.js`. Medição comparativa de `EXPLAIN (ANALYZE, BUFFERS)` em PostgreSQL ativo: **não medido** localmente (daemon Docker indisponível neste ambiente).
- **Limitações e trabalho pendente:** Validar latência comparativa em ambiente com PostgreSQL populado (5.000+ chamados).
- **Prompt(s) e revisão humana:** `IA_LOG.md` entrada #24 e `docs/PROMPTS_LOG.md` Registro 02.

---

## 2. Paginação determinística, metadados e filtro por período na listagem

- **Título e responsável real:** Paginação determinística, metadados compatíveis e filtro por período/múltiplas tags — Eberson Carneiro (`@Mudoviskyy`)
- **Contexto/problema observado:** Em `src/services/chamados.service.js`, a listagem ordenava por um único campo (sujeita a repetições ou omissões em empates de `criadoEm`), aceitava parâmetros negativos de paginação (podendo gerar erro 500 no Prisma), não possuía filtro por período e não informava o total de páginas.
- **Por que a mudança foi necessária:** Garantir paginação estável em massa de dados (5.000 chamados), impedir erros internos por parâmetros inválidos e permitir navegação paginada e filtros temporais sem quebrar consumidores antigos.
- **Alteração e arquivos/PR:**
  - `src/services/chamados.service.js`: extraída `buildListarQuery` com critério secundário `{ id: 'asc' }`, validação HTTP `400` para `pagina`, `limite`, `categoriaId`, `autorId`, `dataInicio` e `dataFim`, filtros por período e múltiplas tags (`tags=a,b`) e suporte opt-in a `incluirMeta=true` (`{ itens, paginacao }`).
  - `src/routes/chamados.routes.js`: emissão dos headers `X-Total-Count` e `X-Total-Pages` quando `incluirMeta=true`.
  - `test/pagination-filters.test.js`: 5 testes unitários cobrindo desempate, validação `400`, filtros e retrocompatibilidade.
- **Como testar (ambiente, dados e comandos):** `npm test` (cobre `test/pagination-filters.test.js`) e `GET /api/chamados?incluirMeta=true&pagina=1&limite=20&dataInicio=2026-10-01&dataFim=2026-10-31`.
- **Resultado antes/depois medido, se aplicável:** `npm test` aprovou 5/5 testes em `test/pagination-filters.test.js`.
- **Limitações e trabalho pendente:** Validação integrada em banco PostgreSQL ativo pendente do ambiente Docker.
- **Prompt(s) e revisão humana:** `IA_LOG.md` entrada #25 e `docs/PROMPTS_LOG.md` Registro 03.

---

## 3. Documentação interativa OpenAPI 3.0 (`/docs` e `/openapi.json`)

- **Título e responsável real:** Especificação OpenAPI 3.0 e interface interativa Swagger UI — Eberson Carneiro (`@Mudoviskyy`)
- **Contexto/problema observado:** A API possuía apenas o arquivo estático `requests.http` e uma lista simples na rota `/`, sem contrato formal OpenAPI nem interface interativa no navegador para explorar e testar os endpoints.
- **Por que a mudança foi necessária:** Padronizar a documentação dos contratos de entrada/saída, filtros, parâmetros e códigos HTTP (`200`, `201`, `400`, `404`, `409`, `503`), facilitando a demonstração e integração por terceiros.
- **Alteração e arquivos/PR:**
  - `docs/openapi.json`: especificação OpenAPI 3.0.3 completa dos endpoints e schemas do SmartHelp.
  - `src/app.js`: novas rotas `GET /openapi.json` e `GET /docs` (Swagger UI), além da atualização da rota raiz `/`.
  - `test/openapi.test.js`: testes HTTP garantindo que `/openapi.json` e `/docs` respondem corretamente mesmo sem banco ativo.
  - `docs/EVOLUCAO.md`: consolidação das evidências de evolução.
- **Como testar (ambiente, dados e comandos):** `npm test` e acesso no navegador a `http://localhost:3000/docs` e `http://localhost:3000/openapi.json`.
- **Resultado antes/depois medido, se aplicável:** Validado por `test/openapi.test.js` integrado à suíte `npm test`.
- **Limitações e trabalho pendente:** A renderização visual completa do `/docs` carrega os assets da Swagger UI via CDN (`unpkg.com`), mantendo `/openapi.json` totalmente funcional offline.
- **Prompt(s) e revisão humana:** `IA_LOG.md` entrada #26 e `docs/PROMPTS_LOG.md` Registro 04.
