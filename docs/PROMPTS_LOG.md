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
