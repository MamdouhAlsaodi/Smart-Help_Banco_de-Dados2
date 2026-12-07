# SmartHelp — escopo da entrega acadêmica

Este documento substitui a proposta inicial de evolução por um resumo do **escopo efetivamente desenvolvido** para a entrega de Banco de Dados II. As ideias não realizadas foram retiradas do escopo desta entrega, não marcadas como concluídas. A proposta anterior permanece no histórico Git do repositório.

**Integrantes:** Mamdouh Alsaudi e Eberson Carneiro (@Mudoviskyy).

## Objetivo

Apresentar o projeto acadêmico de helpdesk, sua modelagem de dados e evolução real, com uso de Git/GitHub e contribuições identificáveis dos integrantes. O projeto anterior já possuía funcionalidades como filtros, paginação, validação básica e painel; as alterações abaixo as ampliam ou melhoram, em vez de afirmar que foram criadas do zero.

## Evolução entregue

- Diagnóstico e roteiro de consultas com dados sintéticos para analisar filtros e dashboard ([PR #18](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/18)).
- Índice composto de status e data, acompanhado de migration, metodologia e medições locais antes/depois ([PR #19](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/19) e [índice de listagem](INDICE-LISTAGEM.md)). Os resultados são específicos do experimento; o custo de escrita não foi medido.
- Agregação das estatísticas do dashboard no PostgreSQL, com testes e comparação de resultados em banco descartável ([PR #20](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/20) e [evolução do dashboard](DASHBOARD-EVOLUCAO.md)).
- Contribuição de Eberson: ordenação determinística, filtros por período e múltiplas tags, metadados opcionais e documentação OpenAPI. A integração preservou a consulta agregada do dashboard existente no `main` e acrescentou validação para filtros enum e datas impossíveis ([PR #24](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/24) e [PR #25](https://github.com/MamdouhAlsaodi/Smart-Help_Banco_de-Dados2/pull/25)).

O histórico dos commits e PRs registra a autoria. Contexto, testes, evidências e limitações constam em [Evolução do SmartHelp](EVOLUCAO.md), no [README](../README.md) e no [registro de IA](../IA_LOG.md).

## Limites do projeto

É um protótipo acadêmico sem autenticação nem autorização de aplicação; não deve ser exposto publicamente nem usado com dados sensíveis. Testes e medições sintéticas demonstram os casos exercitados, não cobertura completa nem desempenho em produção. O audit de dependências identificou alertas remanescentes associados à árvore do Prisma; a atualização principal necessária exige avaliação de compatibilidade.

## Envio

Conforme o prazo informado para a disciplina, confirmar com a dupla o destinatário, turma e disciplina e enviar o link do repositório no dia 07/12/2026, incluindo os nomes completos dos integrantes. Este documento não afirma que o e-mail foi enviado nem substitui a conferência das orientações do professor.
