# Evolução do dashboard

## Contexto e alteração

O endpoint `GET /api/estatisticas` carregava o status, a prioridade e a data de todos os chamados para somar em JavaScript. Agora uma única consulta PostgreSQL calcula os totais gerais, contagens por status e prioridade e os 14 dias UTC, reduzindo a transferência de linhas para a aplicação. A resposta continua com `{ total, status, prioridades, serie }`, incluindo zeros; os totais abrangem todos os chamados, mesmo fora da janela da série.

A consulta parametriza as datas via Prisma e executa os agregados num único statement, com snapshot coerente. `criadoEm` é `timestamp` sem fuso no schema: a comparação pressupõe que seus valores representam UTC, como a leitura anterior do Prisma. Para dados legados gravados por outras ferramentas ou sessões com outro fuso, valide a convenção antes de interpretar os resultados. Contagens são convertidas para números JavaScript, com precisão inteira até `Number.MAX_SAFE_INTEGER`.

## Verificação e medição

Em PostgreSQL 16.15 local descartável, a agregação foi comparada com `summarizeTickets` para tabela vazia, datas-limite UTC, registros futuros e anteriores à janela, e 50.005 chamados sintéticos. Uma chamada HTTP ao endpoint também foi comparada com o resultado anterior. Um teste de integração opcional em `test/dashboard-postgres.test.js` cobre banco vazio, limites UTC e rollback de dados sintéticos; sem opt-in ele é ignorado.

No mesmo banco local, medimos as duas funções equivalentes via Prisma, com 50.005 registros, três aquecimentos e cinco medições: mediana de **202,45 ms** para buscar e resumir todas as linhas versus **26,33 ms** para o agregado. A medição inclui consultas e processamento Node, mas **não** HTTP, concorrência ou latência de rede externa. É uma amostra sintética de uma máquina e não garante desempenho igual em outras cargas; não se mediu impacto sobre escrita. Para testar com outros volumes, condições e distribuição, repita ambas as versões no mesmo ambiente e confira a igualdade dos resultados antes de comparar tempos.

## Teste PostgreSQL opcional

Somente num PostgreSQL descartável local, crie um banco vazio chamado `smarthelp_dashboard_test` e aplique as migrations. Com `DATABASE_URL` apontando para esse banco de teste, execute `SMARTHELP_DASHBOARD_DB_TEST=1 node --test test/dashboard-postgres.test.js`. O teste recusa host não local ou outro nome de banco, exige tabela de chamados vazia e reverte as inserções; ainda assim, use exclusivamente ambiente descartável. Sequências PostgreSQL podem avançar mesmo após rollback. Não use banco de demonstração nem credenciais reais.

## Assistência de IA

Responsável: Mamdouh Alsaudi. Ferramenta de apoio: Pi com GPT-6-Luna. Pedido resumido: avaliar uma agregação PostgreSQL para o dashboard preservando os totais, chaves, valores zero, janela UTC e comportamento da API; testar e medir com dados sintéticos, sem presumir ganho.
