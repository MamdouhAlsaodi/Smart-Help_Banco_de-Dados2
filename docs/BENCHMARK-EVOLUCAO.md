# Consultas para avaliação de desempenho

Este pacote gera SQL fixo para apoiar avaliações. Não implementa melhorias, não cria massa de dados e não se conecta a banco. Uma execução de verificação foi realizada em banco sintético descartável; ainda não há comparação controlada de desempenho antes/depois.

## Escopo das consultas

`node scripts/benchmark/sql.js` gera uma transação `READ ONLY` com três instruções `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)`:

1. **Microbenchmark isolado da tabela base** `Chamado`: filtro fixo por status, ordenação por `criadoEm` e página de 20 linhas. Não representa a listagem completa do Prisma nem o endpoint da API. Exclui deliberadamente o carregamento/assembly de relações (`autor`, `categoria`, `tags`, `solucao`) e custos de rede e requisição. Não use seu tempo para concluir que o endpoint é rápido ou para compará-lo a medições ponta a ponta.
2. Projeção de linhas e colunas usada como entrada para o resumo atual do dashboard em JavaScript.
3. Agregação exploratória por status e prioridade no banco. **Não é equivalente** ao resultado completo do dashboard (incluindo total, buckets vazios e série temporal), não é comparador antes/depois e seu runtime não pode ser interpretado como speedup.

O gerador usa SQL fixo, sem interpolação de entrada, e rejeita argumentos. Não passe URL de conexão, credenciais ou segredos na linha de comando.

## Procedimento futuro — banco descartável

1. Prepare manualmente uma instância PostgreSQL local, descartável e exclusiva para benchmark, com schema/migrations aplicados e dados sintéticos previamente preparados. Não use banco de desenvolvimento, demonstração, produção ou compartilhado. Este pacote não cria, semeia, migra nem limpa banco.
2. Configure a conexão no ambiente do cliente `psql` (por exemplo, `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` e um `PGPASSFILE` protegido). Confirme independentemente que o alvo é o banco descartável. Não forneça uma URL de conexão em argumentos de processo nem a imprima ou registre.
3. Revise localmente o SQL gerado. Só após confirmar o alvo descartável, execute e capture os resultados em formato não alinhado e sem cabeçalhos:

   ```sh
   node scripts/benchmark/sql.js | psql -X -A -t -v ON_ERROR_STOP=1 > benchmark-plans.txt
   ```

   Mantenha o arquivo de saída e metadados fora de locais públicos; os planos podem revelar detalhes do schema e dos dados. Se o alvo não puder ser confirmado como descartável, não execute. A transação `READ ONLY` é proteção adicional, não substitui isolamento.
4. Registre separadamente versão do PostgreSQL, volume e geração da massa sintética, configuração, estado de cache/aquecimento e repetições. Compare casos somente no mesmo ambiente e mantenha os planos associados aos metadados. Não force índices nem altere configuração para influenciar o plano.
5. Para medir o endpoint ou avaliar uma mudança real, planeje uma medição futura ponta a ponta com a mesma requisição, relações carregadas, dados e ambiente antes/depois. A agregação exploratória atual não serve para essa comparação. Os casos atuais também não cobrem todas as combinações de filtros, FTS ou custo de escrita.

`EXPLAIN ANALYZE` executa as consultas para medi-las, mesmo que sejam `SELECT`; portanto, execute somente no banco descartável aprovado.

## Registro de assistência de IA

Responsável: Mamdouh Alsaudi. Ferramenta: Pi com GPT-6-Luna. Solicitação resumida: preparar consultas fixas e não destrutivas para apoiar a medição de listagem e dashboard em PostgreSQL sintético, documentando limites e sem inventar resultados. A execução controlada e a revisão foram feitas separadamente; a comparação real antes/depois permanece pendente.

## Limitação de validação

Os testes locais verificam a geração determinística do texto, alguns marcadores documentados e a rejeição de argumentos inválidos pelo CLI; não demonstram, por si só, segurança SQL. Uma execução controlada das três consultas também foi realizada em PostgreSQL 16.15 descartável, sem rede, com migrations do projeto e 5.000 chamados sintéticos. Ela confirmou execução, não uma comparação antes/depois ou desempenho do endpoint.
