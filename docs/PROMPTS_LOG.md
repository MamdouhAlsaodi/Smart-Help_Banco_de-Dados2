# Log de Conversas e Prompts — SmartHelp

Este arquivo registra o histórico de solicitações (prompts) feitas durante a evolução do projeto **SmartHelp** e as respectivas respostas/decisões técnicas geradas, servindo como evidência auditável para envio ao GitHub.

---

## Registro 01 — Definição dos 5 pontos de melhoria e estruturação do log

**Data:** 03/12/2026  
**Responsável:** Eberson Carneiro (@Mudoviskyy)  

### Solicitação / Prompt do Usuário
> quero 5 pontos a melhorar neste projeto que vamos implementar um por vez, desde funcionalidades até tecnologias. preciso que nossa conversa "prompts"seja registrada em um arquivo log salvando a pergunta/solicitação quanto a sua resposta sendo enviados ao github. cada nova feature é preciso fazer um commit.

### Resposta / Proposta Técnica
Sincronizada a branch `main` local com o `upstream/main` (que já inclui o `docs/PLANO-EVOLUCAO-2026-12.md`, índice composto `status + criadoEm` e o painel de apresentação) e criada a branch `feat/melhorias-smarthelp`.

Propostos **5 pontos de melhoria** (um por vez, com commit dedicado por feature):

1. **Validação Estruturada de Contratos com Zod** *(Tecnologia: `zod` + Middleware de Validação)* — substituir validações manuais, validar IDs numéricos, strings vazias, enums, limites de paginação e retornar `400` padronizado por campo.
2. **Paginação Determinística, Metadados e Filtros Avançados** *(Funcionalidade + Banco)* — adicionar critério secundário de desempate (`id: 'asc'`), metadados opcionais de paginação (`total`, `totalPaginas`) e filtros por intervalo de datas (`dataInicio`/`dataFim`).
3. **Agregação Nativa no PostgreSQL para `/api/estatisticas`** *(Tecnologia: SQL `GROUP BY` e `DATE_TRUNC`)* — mover a agregação do JavaScript (`analytics.service.js`) para o banco de dados, reduzindo tráfego e memória mantendo o mesmo contrato JSON.
4. **Evolução da Busca Inteligente com `ts_headline` e `pg_trgm`** *(Tecnologia: Extensão PostgreSQL + FTS)* — adicionar trechos destacados (`snippet`) nos resultados FTS e tolerância a erros de digitação via similaridade trigram (`pg_trgm`) como fallback.
5. **Documentação Interativa OpenAPI 3.0 + Registro Final de Evolução** *(Tecnologia: OpenAPI/Swagger)* — publicar especificação OpenAPI e rota `/docs` interativa para testes ao vivo, consolidando evidências em `docs/EVOLUCAO.md`.

---

## Registro 02 — Item 3: Agregação Nativa no PostgreSQL para `/api/estatisticas`

**Data:** 03/12/2026  
**Responsável:** Eberson Carneiro (@Mudoviskyy)  

### Solicitação / Prompt do Usuário
> aplique o item 3, e por fim me explique como isso impacta no sistema.

### Resposta / Implementação Realizada
Implementada a agregação nativa no PostgreSQL para o endpoint `GET /api/estatisticas`:

- **`src/services/analytics.service.js`**:
  - Criadas as funções `buildEmptySeries`, `buildStatisticsFromAggregates` e `getEstatisticas`.
  - Em vez de carregar todas as linhas da tabela `Chamado` com `findMany`, `getEstatisticas` executa três consultas agregadas em paralelo (`Promise.all`): `groupBy` por `status`, `groupBy` por `prioridade` e `$queryRaw` com `DATE_TRUNC('day', "criadoEm")` + `COUNT(*)` restrito à janela de `days` dias (14 dias por padrão).
  - Mantido o mesmo contrato JSON de saída (`{ total, status, prioridades, serie }`), preservando categorias zeradas e compatibilidade com `summarizeTickets`.
- **`src/app.js`**:
  - Rota `GET /api/estatisticas` atualizada para chamar `getEstatisticas()`.
- **`test/analytics.test.js`**:
  - Adicionados testes unitários validando a equivalência exata com `summarizeTickets` e garantindo que `getEstatisticas` não chama `findMany` e executa `groupBy` + `DATE_TRUNC` com a janela UTC correta.
- **Validação:** `npm test` executado com sucesso (49 aprovados, 0 falhas, 1 skip de Compose sem daemon Docker).

### Impacto no Sistema
- **Memória e Rede (Node.js ↔ PostgreSQL):** antes, trafegavam $N$ registros pela rede e todos ficavam em memória no Node.js ($O(N)$); agora trafegam apenas ~4 linhas de status, ~3 de prioridade e até 14 linhas de série diária ($O(1)$ na aplicação).
- **Uso de Índices:** o `WHERE "criadoEm" >= ... AND "criadoEm" < ...` permite ao PostgreSQL aproveitar o índice B-tree existente em `Chamado.criadoEm`.
- **Escalabilidade e Latência:** o custo na camada Node.js passa a ser constante mesmo se a tabela crescer para centenas de milhares de chamados, mantendo o painel `/painel` 100% compatível.

---

## Registro 03 — Item 2: Paginação Determinística, Metadados e Filtro por Período

**Data:** 04/12/2026  
**Responsável:** Eberson Carneiro (@Mudoviskyy)  

### Solicitação / Prompt do Usuário
> pode aplicar o item 2, e me explique como ele vai melhorar o sistema ao final da implementação. pode enviar ao git para gerar registro.

### Resposta / Implementação Realizada
Implementada a paginação determinística, metadados compatíveis e filtros por período e múltiplas tags em `GET /api/chamados`:

- **`src/services/chamados.service.js`**:
  - Extraída a função `buildListarQuery(filtros)` com validação explícita (`400`) para `pagina`, `limite`, `categoriaId`, `autorId`, `dataInicio` e `dataFim`.
  - Adicionado critério secundário determinístico `[{ [campo]: direcao }, { id: 'asc' }]` no `orderBy` para impedir repetições ou omissões em páginas consecutivas quando há empates de ordenação.
  - Adicionados filtros por intervalo de datas (`dataInicio` e `dataFim`, com inclusão até `23:59:59.999Z` em datas `YYYY-MM-DD` e rejeição de intervalo invertido) e múltiplas tags (`tags=vpn,rede`).
  - Adicionado suporte opt-in a `incluirMeta=true`, retornando `{ itens, paginacao: { total, pagina, limite, totalPaginas, temProxima, temAnterior } }` via `Promise.all([findMany, count])`, preservando o retorno em array por padrão para compatibilidade retroativa.
- **`src/routes/chamados.routes.js`**:
  - Adicionados cabeçalhos `X-Total-Count` e `X-Total-Pages` quando `incluirMeta=true`.
- **`test/pagination-filters.test.js`**:
  - Adicionados 5 testes unitários cobrindo ordenação determinística, limites/validação `400`, filtro por período/tags e compatibilidade retroativa da listagem.
- **Validação:** `npm test` executado com sucesso (54 aprovados, 0 falhas, 1 skip de Compose sem daemon Docker).

### Como Melhora o Sistema
- **Consistência na Paginação:** em lotes inseridos no mesmo instante (como os 5.000 chamados do `seed.js`), o desempate por `id asc` garante que nenhum chamado apareça duplicado ou seja pulado entre páginas.
- **Proteção contra Erros 500:** parâmetros inválidos (`pagina=0`, `pagina=-1`, `dataInicio` inválida) agora são bloqueados com `400 Bad Request` antes de chegarem ao Prisma/PostgreSQL.
- **Navegação Rica sem Quebrar Consumidores:** o painel ou novos clientes podem usar `incluirMeta=true` para exibir total de páginas e botões Anterior/Próxima, enquanto scripts e rotas antigas continuam recebendo o array esperado.
- **Consultas Temporais e por Múltiplas Tags:** viabiliza relatórios e filtros por período aproveitando o índice composto `(status, criadoEm)` e o índice `criadoEm`.

---

## Registro 04 — Item 5: Documentação Interativa OpenAPI 3.0 (`/docs`) e Relatório de Evolução

**Data:** 07/12/2026  
**Responsável:** Eberson Carneiro (@Mudoviskyy)  

### Solicitação / Prompt do Usuário
> vamos com o item 5, quero explicação ao fim de como isso

### Resposta / Implementação Realizada
Implementada a especificação OpenAPI 3.0.3, interface interativa `/docs` e consolidação do documento `docs/EVOLUCAO.md`:

- **`docs/openapi.json`**:
  - Especificação OpenAPI 3.0.3 completa descrevendo todas as rotas (`/`, `/health`, `/api/estatisticas`, `/api/chamados`, `/api/chamados/{id}`, `/api/chamados/{id}/resolver`, `/api/busca`, `/api/categorias`, `/api/usuarios`), parâmetros de filtro/paginação, schemas e respostas HTTP (`200`, `201`, `400`, `404`, `409`, `503`).
- **`src/app.js`**:
  - Adicionados os endpoints `GET /openapi.json` e `GET /docs` (interface Swagger UI carregando `/openapi.json`), e atualizada a rota raiz `/` para referenciar `/docs` e `/openapi.json`.
- **`docs/EVOLUCAO.md`**:
  - Criado o relatório consolidado de evolução seguindo o modelo do `docs/PLANO-EVOLUCAO-2026-12.md`, registrando contexto, alterações, testes e limitações das melhorias implementadas.
- **`test/openapi.test.js`**:
  - Adicionados 3 testes HTTP verificando `GET /openapi.json`, `GET /docs` e `GET /` sem dependência de banco ativo.
- **Validação:** `npm test` executado com sucesso (57 aprovados, 0 falhas, 1 skip de Compose sem daemon Docker).

### Como Isso Melhora o Sistema
- **Documentação Viva e Testável:** qualquer pessoa (professor, colega ou ferramenta externa) acessa `http://localhost:3000/docs` no navegador para visualizar parâmetros, formatos JSON e testar requisições diretamente sem precisar editar `requests.http` ou usar curl manualmente.
- **Contrato Formal Padronizado:** o arquivo `/openapi.json` segue o padrão da indústria (OpenAPI 3.0.3), podendo ser importado direto no Postman, Insomnia ou geradores de clientes.
- **Rastreabilidade para Entrega:** o `docs/EVOLUCAO.md` reúne o antes/depois, os arquivos alterados e os limites reais de validação em um único documento pronto para apresentação.
