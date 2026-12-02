# Índice composto para listagem por status

## Motivação e alteração

A listagem pode filtrar `Chamado` por `status` e ordenar por `criadoEm`. O índice composto `Chamado_status_criadoEm_idx` (`status`, `criadoEm`) dá ao PostgreSQL um caminho que atende ao filtro e à ordenação. Ele é declarado em `prisma/schema.prisma` e criado por uma migration incremental, sem alterar nem reescrever os índices existentes.

## Medição observada

Microbenchmark isolado em PostgreSQL 16.15, sem rede, com 50.000 chamados sintéticos, dos quais 515 tinham status `ABERTO`. Foi executado o mesmo SELECT de colunas da tabela base, `WHERE status = 'ABERTO' ORDER BY criadoEm DESC LIMIT 20 OFFSET 0`, em cache aquecido, com 3 aquecimentos e 11 medições. A mediana de execução observada foi de **0,216 ms** antes (índice `Chamado_criadoEm_idx`) e **0,101 ms** depois (índice `Chamado_status_criadoEm_idx`), com linhas retornadas idênticas. O plano anterior removeu 1.869 linhas pelo filtro; o posterior aplicou `status` como condição do índice. O índice novo ocupou **1.589.248 bytes** nessa amostra.

## Reprodução da massa sintética

Somente em banco descartável, com as migrations anteriores aplicadas, crie um usuário e uma categoria sintéticos com IDs 1. Em seguida, execute:

```sql
INSERT INTO "Chamado" (titulo, descricao, status, prioridade, "autorId", "categoriaId", "criadoEm", "atualizadoEm")
SELECT 'Chamado ' || i, 'Texto sintetico',
  CASE WHEN i % 97 = 0 THEN 'ABERTO'::"Status" ELSE 'FECHADO'::"Status" END,
  CASE WHEN i % 3 = 0 THEN 'ALTA'::"Prioridade" ELSE 'MEDIA'::"Prioridade" END,
  1, 1, timestamp '2026-01-01' + i * interval '1 minute', now()
FROM generate_series(1, 50000) AS i;
ANALYZE "Chamado";
```

Execute a consulta de listagem de `scripts/benchmark/sql.js` usando `EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)` três vezes para aquecer e mais 11 vezes para medir; registre a mediana dos valores `Execution Time`. Aplique então a migration do índice, rode novamente `ANALYZE` e repita as mesmas consultas. Confira as linhas retornadas, planos e tamanho via `pg_relation_size`. Para medir o antes, a migration nova não pode já estar aplicada; nunca remova índices de um banco de uso real. Tempos e planos variam por máquina, distribuição e cache.

Os tempos individuais e um plano representativo de cada fase estão em [`INDICE-LISTAGEM-RESULTADOS.json`](INDICE-LISTAGEM-RESULTADOS.json).

## Limites

Este é um microbenchmark sintético, seletivo e local de consulta SQL, não uma medida da listagem completa do Prisma nem da API: não inclui relações, rede ou processamento da aplicação. Os valores não são meta de latência nem previsão universal; o PostgreSQL escolhe o plano e não foi forçado. O custo adicional de escrita/manutenção do índice não foi medido e deve ser considerado, assim como seu espaço em disco. A cadeia de migrations foi exercitada em banco descartável vazio e em outro com 25 chamados preexistentes; nesse teste os dados permaneceram iguais. A migration ainda precisa ser aplicada no ambiente da dupla.

A migration usa `CREATE INDEX` convencional, que pode bloquear escritas enquanto o índice é construído; planejar uma janela adequada antes de aplicá-la em ambiente com tráfego. O índice simples de status permanece por compatibilidade, mas pode ser redundante: avaliar espaço, custo de escrita e consultas reais antes de decidir removê-lo.

## Pedido resumido

Responsável: Mamdouh Alsaudi. Ferramenta de apoio: Pi com GPT-6-Luna. Pedido resumido: adicionar somente o índice composto medido para consultas que filtram por status e ordenam por data de criação, acompanhando-o com uma migration incremental, testes e documentação honesta da medição e de seus limites. Sem alterar o trabalho adjacente de validação, filtros ou paginação.
