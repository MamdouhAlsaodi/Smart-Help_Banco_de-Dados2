# Evolução do SmartHelp

**Base desta entrega:** `66e4921ebe3f518e96fcbc67b44037cb1ffd9759` (`main`). Esta documentação registra o trabalho efetivamente integrado e separa evidências de itens ainda pendentes. O objetivo acadêmico descrito no [plano](PLANO-EVOLUCAO-2026-12.md) é demonstrar evolução com contexto, motivo, mudança e evidência, sem atribuir atividades que não possam ser confirmadas.

## Trabalho integrado

| Contexto e motivo | Mudança entregue | Evidência e limites |
|---|---|---|
| Era necessário transformar a proposta de evolução em etapas verificáveis, sem tratar sugestões como trabalho concluído. | **PR #17 — plano de evolução:** critérios, diagnóstico do que já existia, etapas propostas e fluxo colaborativo. | [PR #17](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/17) · [plano](PLANO-EVOLUCAO-2026-12.md). É planejamento, não implementação de todas as etapas. |
| Faltava um roteiro reproduzível para inspecionar consultas de listagem e dashboard antes de decidir otimizações. | **PR #18 — diagnósticos SQL:** gerador de três consultas fixas com `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` e procedimento futuro em banco descartável. | [PR #18](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/18) · [metodologia e limites](BENCHMARK-EVOLUCAO.md). Verificação registrada: PostgreSQL 16.15 descartável, migrations e 5.000 chamados sintéticos; confirma execução, não comparação antes/depois. O microbenchmark não mede endpoint, relações, rede ou custo de escrita; a agregação exploratória não representa o dashboard completo. |
| A listagem por status e data justificava avaliar um índice composto, em vez de presumir benefício. | **PR #19 — índice composto** `Chamado_status_criadoEm_idx` (`status`, `criadoEm`), schema, migration e medição documentada. | [PR #19](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/19) · [método e limites](INDICE-LISTAGEM.md) · [resultados/plano JSON](INDICE-LISTAGEM-RESULTADOS.json). Em PostgreSQL 16.15, 50.000 linhas sintéticas, 515 `ABERTO`, 3 aquecimentos e 11 amostras: mediana da consulta SQL isolada 0,216 ms antes e 0,101 ms depois; linhas retornadas idênticas; índice de 1.589.248 bytes. Resultado local e sintético, não previsão universal nem medição da API. Custo de escrita não medido; migration ainda pendente de aplicação no ambiente da dupla. |

A comparação do índice usa o mesmo `SELECT` com `WHERE status = 'ABERTO' ORDER BY criadoEm DESC LIMIT 20 OFFSET 0`, cache aquecido e mediana de `Execution Time`; planos representativos, amostras e receita de reprodução estão no JSON e em [INDICE-LISTAGEM.md](INDICE-LISTAGEM.md). O [roteiro de benchmark](BENCHMARK-EVOLUCAO.md) documenta `node scripts/benchmark/sql.js` e, **somente depois de confirmar um PostgreSQL descartável**, a execução protegida `node scripts/benchmark/sql.js | psql -X -A -t -v ON_ERROR_STOP=1 > benchmark-plans.txt`. `EXPLAIN ANALYZE` executa consultas; não usar banco de desenvolvimento, demonstração, produção ou compartilhado. O arquivo de resultados documenta a massa sintética e o procedimento para comparação do índice.

## O que não é uma mudança desta fase

Filtros, ordenação, paginação, validação básica e painel já existiam antes desta evolução; não foram criados do zero nem devem ser atribuídos a estes PRs. O plano registra esses pontos de partida. Na base indicada, o [PR #20](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/20), com proposta de otimização do dashboard e medições próprias, estava aberto e ainda não integrava o `main`. Confira sua situação atual no GitHub.

## Participação, IA e próximos passos

Os registros dos PRs e documentos consultados identificam Mamdouh Alsaudi nas mudanças #17–#19. A dupla pode acrescentar a este documento as próximas contribuições reais de cada integrante, com autoria, contexto, testes e links verificáveis; o histórico anterior do projeto permanece nos commits e PRs do repositório.

O plano registra para sua proposta Hermes Agent (GPT-6.1 Terra); os documentos de diagnóstico e índice registram assistência do Pi com GPT-6-Luna e resumem os respectivos pedidos. Este documento foi preparado com **Pi GPT-6-Luna, a pedido de Mamdouh**. Esses registros resumem prompts, não transcrições completas.

A orientação de entrega é enviar o link por e-mail **somente em 07/12/2026**. Antes, confirmar com a dupla os nomes completos, turma, disciplina e destinatário. Esta documentação não envia e-mail nem confirma esses dados.
