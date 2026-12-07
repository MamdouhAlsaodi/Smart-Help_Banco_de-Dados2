import prisma from '../lib/prisma.js';

const CAMPOS_ORDENACAO = ['criadoEm', 'atualizadoEm', 'titulo', 'prioridade', 'status'];
const STATUS_VALIDOS = ['ABERTO', 'EM_ATENDIMENTO', 'RESOLVIDO', 'FECHADO'];
const PRIORIDADES_VALIDAS = ['BAIXA', 'MEDIA', 'ALTA'];

function criarErroHttp(mensagem, status = 400) {
  const error = new Error(mensagem);
  error.status = status;
  return error;
}

function parseInteiroPositivo(valor, nomeCampo) {
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < 1) {
    throw criarErroHttp(`Parâmetro "${nomeCampo}" deve ser um inteiro positivo.`);
  }
  return numero;
}

function parseDataFiltro(valor, nomeCampo, fimDoDia = false) {
  const texto = String(valor).trim();
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ? `${texto}T${fimDoDia ? '23:59:59.999Z' : '00:00:00.000Z'}`
    : texto;
  const data = new Date(iso);
  const parteData = texto.match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/)?.[1];
  const dataCalendario = parteData ? new Date(`${parteData}T00:00:00.000Z`) : null;
  const calendarioImpossivel = dataCalendario
    && (Number.isNaN(dataCalendario.valueOf()) || dataCalendario.toISOString().slice(0, 10) !== parteData);
  if (Number.isNaN(data.valueOf()) || calendarioImpossivel) {
    throw criarErroHttp(`Parâmetro "${nomeCampo}" possui data inválida.`);
  }
  return data;
}

export function buildListarQuery(filtros = {}) {
  const {
    status,
    prioridade,
    categoriaId,
    autorId,
    tag,
    tags,
    dataInicio,
    dataFim,
    limite = 20,
    pagina = 1,
    ordenarPor = 'criadoEm',
    ordem = 'desc'
  } = filtros;

  const paginaAtual = filtros.pagina !== undefined ? parseInteiroPositivo(pagina, 'pagina') : 1;
  const limiteSolicitado = filtros.limite !== undefined ? parseInteiroPositivo(limite, 'limite') : 20;
  const take = Math.min(limiteSolicitado, 100);
  const skip = (paginaAtual - 1) * take;

  const campo = CAMPOS_ORDENACAO.includes(ordenarPor) ? ordenarPor : 'criadoEm';
  const direcao = ordem === 'asc' ? 'asc' : 'desc';

  const where = {};
  if (status) {
    if (!STATUS_VALIDOS.includes(status)) throw criarErroHttp('Parâmetro "status" inválido.');
    where.status = status;
  }
  if (prioridade) {
    if (!PRIORIDADES_VALIDAS.includes(prioridade)) throw criarErroHttp('Parâmetro "prioridade" inválido.');
    where.prioridade = prioridade;
  }
  if (categoriaId !== undefined && categoriaId !== '') {
    where.categoriaId = parseInteiroPositivo(categoriaId, 'categoriaId');
  }
  if (autorId !== undefined && autorId !== '') {
    where.autorId = parseInteiroPositivo(autorId, 'autorId');
  }

  if (tags) {
    const listaTags = String(tags)
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    if (listaTags.length > 0) {
      where.tags = { some: { nome: { in: listaTags } } };
    }
  } else if (tag) {
    where.tags = { some: { nome: String(tag).trim() } };
  }

  if (dataInicio || dataFim) {
    const criadoEm = {};
    if (dataInicio) criadoEm.gte = parseDataFiltro(dataInicio, 'dataInicio', false);
    if (dataFim) criadoEm.lte = parseDataFiltro(dataFim, 'dataFim', true);
    if (criadoEm.gte && criadoEm.lte && criadoEm.gte > criadoEm.lte) {
      throw criarErroHttp('Parâmetro "dataInicio" não pode ser maior que "dataFim".');
    }
    where.criadoEm = criadoEm;
  }

  return {
    paginaAtual,
    take,
    skip,
    where,
    // Critério secundário determinístico evita repetições/omissões em empates de ordenação.
    orderBy: [{ [campo]: direcao }, { id: 'asc' }]
  };
}

export const chamadosService = {
  async listar(filtros = {}, prismaClient = prisma) {
    const { incluirMeta } = filtros;
    const { paginaAtual, take, skip, where, orderBy } = buildListarQuery(filtros);

    const queryOptions = {
      where,
      take,
      skip,
      orderBy,
      include: {
        autor: { select: { id: true, nome: true, email: true } },
        categoria: true,
        tags: true,
        solucao: true
      }
    };

    const retornarMeta = incluirMeta === true || incluirMeta === 'true';
    if (!retornarMeta) {
      return prismaClient.chamado.findMany(queryOptions);
    }

    const [itens, total] = await Promise.all([
      prismaClient.chamado.findMany(queryOptions),
      prismaClient.chamado.count({ where })
    ]);

    const totalPaginas = Math.max(1, Math.ceil(total / take));

    return {
      itens,
      paginacao: {
        total,
        pagina: paginaAtual,
        limite: take,
        totalPaginas,
        temProxima: paginaAtual < totalPaginas,
        temAnterior: paginaAtual > 1
      }
    };
  },

  async buscarPorId(id) {
    return prisma.chamado.findUnique({
      where: { id },
      include: {
        autor: { select: { id: true, nome: true, email: true } },
        categoria: true,
        tags: true,
        solucao: true
      }
    });
  },

  async criar(dados) {
    const { titulo, descricao, prioridade = 'MEDIA', autorId, categoriaId, tags = [] } = dados;

    if (!titulo || !descricao || !autorId || !categoriaId) {
      const error = new Error('Campos obrigatórios: titulo, descricao, autorId, categoriaId');
      error.status = 400;
      throw error;
    }

    return prisma.chamado.create({
      data: {
        titulo,
        descricao,
        prioridade,
        autorId: Number(autorId),
        categoriaId: Number(categoriaId),
        tags: {
          connectOrCreate: tags.map(tagNome => ({
            where: { nome: tagNome },
            create: { nome: tagNome }
          }))
        }
      },
      include: {
        autor: true,
        categoria: true,
        tags: true
      }
    });
  },

  async atualizar(id, dados) {
    const permitidos = {};
    if (dados.titulo !== undefined) permitidos.titulo = String(dados.titulo);
    if (dados.descricao !== undefined) permitidos.descricao = String(dados.descricao);
    if (dados.prioridade !== undefined) permitidos.prioridade = dados.prioridade;
    if (dados.categoriaId !== undefined) permitidos.categoriaId = Number(dados.categoriaId);
    if (dados.status !== undefined) {
      permitidos.status = dados.status;
    }

    if (Object.keys(permitidos).length === 0) {
      const error = new Error('Nenhum campo válido para atualizar (titulo, descricao, prioridade, categoriaId, status)');
      error.status = 400;
      throw error;
    }

    if (permitidos.status && !['ABERTO', 'EM_ATENDIMENTO', 'RESOLVIDO', 'FECHADO'].includes(permitidos.status)) {
      const error = new Error('Status inválido (ABERTO, EM_ATENDIMENTO, RESOLVIDO, FECHADO)');
      error.status = 400;
      throw error;
    }

    const existente = await prisma.chamado.findUnique({
      where: { id },
      include: { solucao: true }
    });
    if (!existente) {
      const error = new Error('Chamado não encontrado');
      error.status = 404;
      throw error;
    }
    // Reabertura preserva a solução vinculada; nenhum dado anterior é removido.

    return prisma.chamado.update({
      where: { id },
      data: permitidos,
      include: {
        autor: { select: { id: true, nome: true, email: true } },
        categoria: true,
        tags: true,
        solucao: true
      }
    });
  },

  async resolver(id, dados) {
    const { texto, responsavelId } = dados;

    if (!texto || !responsavelId) {
      const error = new Error('Campos obrigatórios: texto, responsavelId');
      error.status = 400;
      throw error;
    }

    return prisma.$transaction(async (tx) => {
      const solucao = await tx.solucao.create({
        data: {
          texto,
          chamadoId: id,
          responsavelId: Number(responsavelId)
        }
      });

      const chamado = await tx.chamado.update({
        where: { id },
        data: {
          status: 'RESOLVIDO'
        },
        include: {
          solucao: true,
          autor: true,
          categoria: true,
          tags: true
        }
      });

      return chamado;
    });
  }
};

export default chamadosService;
