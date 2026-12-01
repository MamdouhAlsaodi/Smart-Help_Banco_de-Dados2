# SmartHelp — plano de evolução para a próxima entrega

**Situação:** proposta de trabalho, ainda não implementada nem aprovada pela dupla.

**Base analisada:** `main` em `0f21fe87c8485d15dd3326179d89fff9fbabe4fc`.

**Dupla:** Mamdouh Alsaudi e Eberson Carneiro (@Mudoviskyy).

**Prazo informado pelo professor:** 07/12/2026. Enviar o link por e-mail **somente nesse dia**, incluindo nomes completos dos dois integrantes, turma e disciplina. Confirmar com a dupla os dados e o destinatário; não enviar automaticamente.

## 1. Objetivo e critérios do professor

Mostrar uma evolução real do projeto anterior: identificar problemas ou oportunidades, implementar e testar melhorias, registrar prompts utilizados, fazer commits e pushes ao longo do trabalho e documentar **o contexto, o motivo, a alteração e a evidência** de cada melhoria. Os dois integrantes devem participar de forma real e identificável, sem fabricar autoria ou atividade. A lista abaixo é uma proposta de evolução, não uma declaração de que o professor exigiu cada funcionalidade específica.

## 2. Ponto de partida — não reimplementar o que existe

Constatações por leitura de código na base acima, ainda sem repetir toda a validação funcional nesta etapa:

- **Índices:** há índices B-tree de autor, categoria, status e data no modelo `prisma/schema.prisma` e um índice GIN para busca textual na migration `20261008b_full_text_search`. `docs/DESEMPENHO-FTS.md` contém uma medição histórica para 5.000 chamados; ela não é, por si só, comparação controlada antes/depois para qualquer novo índice.
- **Filtros:** `src/services/chamados.service.js` já aceita status, prioridade, categoria, autor e tag, além de ordenação. O caminho completo da interface, combinações e entradas inválidas precisam de nova conferência antes de propor mudanças.
- **Paginação:** a mesma listagem já usa `pagina`, `limite`, `skip` e `take` com limite máximo 100. É necessário avaliar os limites inferiores, entradas inválidas, estabilidade de ordenação e navegação na interface; não presumir metadados ou controles completos.
- **Validação:** há verificações básicas na criação e na atualização, além de enums e relações no schema; isso não significa cobertura completa de tipos, limites e erros.
- **Dashboard:** `/api/estatisticas` e `/painel` já existem; a rota atual lê status, prioridade e data de todos os chamados e agrega em JavaScript. Avaliar comportamento, correção e custo com dados sintéticos antes de otimizar.
- **Benchmark:** há notas de FTS e script de demonstração (`src/demo.js`), mas ainda é necessário definir e executar uma comparação reproduzível para cada melhoria proposta; não apresentar números anteriores como resultados desta fase.

A lista de ideias abaixo amplia, verifica ou corrige funcionalidades existentes. Nenhum resultado de teste ou ganho de desempenho é presumido.

## 3. Trabalho proposto, por etapas pequenas

### A. Diagnóstico e linha de base — ambos
- [ ] Ambos sincronizam com o `main` e executam instalação, testes e aplicação em ambiente isolado, sem usar dados de terceiros.
- [ ] Escolher fluxos reais: listagem com filtros combinados, páginas, criação/edição inválida, busca textual e painel. Registrar comportamento atual, limitações e comandos.
- [ ] Usar dados sintéticos reproduzíveis; registrar versão PostgreSQL, volume, configuração e estado do cache. Capturar contagens, tempo e `EXPLAIN (ANALYZE, BUFFERS)` das consultas selecionadas, com `ANALYZE` após povoamento.
- [ ] Registrar evidência do antes sem alterar nem apagar banco de demonstração existente; comparações destrutivas apenas em banco/container de teste criado para isso.

### B. Validação e integridade — API
- [ ] Validar criação, atualização, resolução, parâmetros de filtro, IDs e paginação: tipos, strings vazias/apenas espaços, enums, inteiros positivos, valores excessivos e referências inexistentes.
- [ ] Padronizar respostas HTTP apropriadas, mantendo contratos e regras de ciclo de vida que já funcionam; testar caminhos válidos e inválidos, bordas e ausência de escrita em rejeições.
- [ ] Cobrir API + PostgreSQL real isolado, além dos testes unitários. Investigar a preservação da solução na reabertura, sem apagar dados anteriores.

### C. Filtros e paginação — API e interface
- [ ] Verificar e melhorar a combinação de status, prioridade e categoria; testar filtros individuais e combinados, sem resultados e parâmetros inválidos.
- [ ] Validar páginas/limites, adicionar critério secundário determinístico em empates e verificar páginas consecutivas sem repetições/omissões em dados estáveis.
- [ ] Se for necessário para navegação, propor metadados ou endpoint compatível sem quebrar consumidores existentes. Conferir controles de filtro/páginas na interface real, estados vazios e atualização após mudanças.

### D. Índices e consultas — PostgreSQL
- [ ] Analisar os planos reais dos filtros e ordenações escolhidos; propor índice composto apenas quando as medições e o volume justificarem, evitando duplicar índices existentes.
- [ ] Criar migration reproduzível, testar em banco vazio e atualização de banco de teste com dados existentes; comparar antes/depois com mesma consulta e parâmetros.
- [ ] Registrar também custo de inserção/atualização e tamanho dos índices quando pertinente; não forçar uso de índice nem prometer ganho universal.

### E. Dashboard — estatísticas reais
- [ ] Conferir totais por status/prioridade e série temporal contra dados conhecidos, incluindo banco vazio e transições de status.
- [ ] Medir o custo da leitura de todas as linhas atual. Se houver benefício demonstrável, agregar no PostgreSQL mantendo a resposta compatível, o intervalo e a semântica de datas/UTC; caso contrário, documentar a decisão.
- [ ] Validar visualmente o painel ligado à API e ao banco reais em ambiente de demonstração, com estados de carregamento/erro/vazio.

### F. Benchmark e documentação final
- [ ] Preparar script ou roteiro reproduzível para consultas representativas (filtro + ordenação, busca FTS e estatísticas), com massa sintética, aquecimento, número de repetições, mediana e percentis quando fizer sentido.
- [ ] Registrar resultados **antes e depois**, plano, tempo, buffers e limitações do ambiente; não alterar `enable_seqscan` para fabricar resultados nem prometer que índices sempre serão escolhidos. Reportar regressões ou ausência de ganho.
- [ ] Atualizar ou criar `docs/EVOLUCAO.md` com uma seção por mudança: cenário/problema, por que mudar, solução, arquivos/PR, autoria real, teste e resultado observado, limites e próximos passos. Atualizar `README.md`, `requests.http` e `docs/DESEMPENHO-FTS.md` quando aplicável.
- [ ] Atualizar `IA_LOG.md` com prompts reais, responsável, ferramenta, resultado aproveitado/rejeitado e revisão humana; remover dados pessoais, senhas, tokens e URLs privadas antes de publicar.

## 4. Organização da dupla e fluxo Git/GitHub

**Distribuição inicial sugerida, sujeita ao acordo dos dois:** Mamdouh pode cuidar de diagnóstico SQL, índices e benchmark; Eberson pode conduzir validação, filtros/paginação ou testes de API; ambos revisam, integram e documentam. Essas são propostas, não afirmações de trabalho já realizado. Cada integrante escolhe e executa mudanças reais, podendo usar IA como apoio, mas permanece responsável por compreendê-las e revisá-las.

1. Confirmar acesso ao mesmo repositório e usar a própria conta GitHub. Cada pessoa configura `user.name` e um e-mail **verificado na própria conta** (ou seu noreply correspondente); conferir com `git config user.name` e `git config user.email`. Nunca assumir a identidade do colega ou fazer commits em nome dele.
2. Atualizar o `main` limpo com `git switch main` e `git pull --ff-only origin main`. Se houver arquivos locais modificados, preservá-los e resolver antes; nunca dar reset ou force push para contornar conflitos.
3. Criar uma branch curta por tarefa, por exemplo `git switch -c feat/validacao-chamados` ou `git switch -c perf/indices-listagem`. Combinar previamente quais arquivos cada um altera para reduzir conflitos.
4. Desenvolver a parte própria, rodar os testes adequados, consultar `git status` e `git diff`, e adicionar **apenas arquivos relacionados** com `git add caminho/do/arquivo`. Não subir `.env`, credenciais, dumps, dados pessoais, `node_modules` ou logs privados.
5. Fazer commits pequenos e honestos após mudanças compreensíveis, por exemplo `fix: valida limites de paginacao`, `perf: otimiza consulta de chamados` ou `test: cobre filtros combinados`. Não criar commits vazios ou reescrever autoria só para aumentar a contagem.
6. Publicar a própria branch: `git push -u origin NOME-DA-BRANCH`; abrir Pull Request para `main` com contexto, por que, alterações, testes executados e limites. Registrar prompts relevantes em `IA_LOG.md` e vincular a documentação de evolução.
7. O outro integrante revisa o PR no GitHub, comenta e testa quando aplicável. Resolver comentários, conflitos e CI no próprio PR; não fazer merge em CI vermelho nem burlar proteções. A dupla decide quem integra, sem usar a conta do outro.
8. Após o merge, confirmar no GitHub o commit integrado e atualizar a cópia local antes de iniciar trabalho dependente. Se alguém já estiver trabalhando em uma branch antiga, integrar o `main` atualizado com cuidado e repetir os testes relevantes.
9. Conferir em **Commits**, PRs e perfil que cada contribuição aparece associada à conta correta. O GitHub pode demorar para atualizar o gráfico de contribuições; histórico e autoria real importam mais que uma contagem.

## 5. Evidência e entrega

### Checklist de conclusão
- [ ] Melhorias priorizadas pela dupla implementadas em PRs pequenos e revisadas; itens adiados claramente marcados.
- [ ] Os dois integrantes fizeram contribuições próprias e identificáveis, sem fabricar commits, reviews ou prompts.
- [ ] `npm test` e testes de integração pertinentes executados; registrar comandos, ambiente, contagens e limitações reais. Testes dependentes de PostgreSQL devem rodar em banco isolado.
- [ ] Migrations aplicadas do zero e em banco de teste preexistente; dados reais ou demo preservados.
- [ ] Antes/depois do benchmark registrado com metodologia e sem generalizações indevidas; se não houver ganho, documentar isso.
- [ ] Filtros, paginação, validação e dashboard testados conforme o que efetivamente for alterado; interface real revisada quando houver mudança visual.
- [ ] `docs/EVOLUCAO.md`, `IA_LOG.md`, README e exemplos atualizados conforme alterações reais; verificação de segredos antes de cada push.
- [ ] Dupla ensaiou execução e conferiu link, nomes completos, turma e disciplina.
- [ ] **Em 07/12/2026**, enviar por e-mail o link do GitHub com os nomes completos da dupla, turma e disciplina, conforme instrução do professor. Não enviar antes; confirmar destinatário e horário diretamente com a dupla.

### Cronograma sugerido, ajustável à disponibilidade
- **01–02/12:** diagnóstico, divisão real e baseline.
- **02–04/12:** validação, filtros/paginação e primeiros PRs.
- **03–05/12:** índices, dashboard e medições, com revisão cruzada.
- **05–06/12:** integração, documentação, testes e ensaio.
- **07/12:** revisão final e envio do e-mail conforme instrução do professor.

## Registro de assistência de IA nesta proposta

Responsável: Mamdouh Alsaudi, com apoio de Hermes Agent (GPT-6.1 Terra). Prompt resumido: analisar a orientação do professor e planejar melhorias de índices, filtros, paginação, validação, dashboard e benchmark, incluindo colaboração no GitHub. Resultado: esta proposta baseada na leitura do código; implementação, medições e aprovação da dupla permanecem pendentes. Não se presume participação do colega nesta atividade.

## 6. Modelo para cada melhoria documentada

```text
Título e responsável real:
Contexto/problema observado:
Por que a mudança foi necessária:
Alteração e arquivos/PR:
Como testar (ambiente, dados e comandos):
Resultado antes/depois medido, se aplicável:
Limitações e trabalho pendente:
Prompt(s) e revisão humana: referência à entrada correspondente de IA_LOG.md
```

Não preencher resultados com suposições. Quando não houver medição, registrar explicitamente **não medido**.
