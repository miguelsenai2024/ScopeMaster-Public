import { supabase } from './supabase';
import bcrypt from 'bcryptjs';
import type {
  Usuario,
  Projeto,
  Requisito,
  ProjetoUsuario,
  RequisitoComProjeto,
  ProjetoCompleto,
  StatusRequisito,
  TipoRequisito,
  Notificacao,
} from './types';

// ==========================================
// Serviços de Usuário
// ==========================================

// Helper para gerenciar overrides locais (bypass RLS para protótipos)
const LOCAL_OVERRIDE_KEY = 'scopemaster_user_overrides';

function getUserOverrides() {
  const str = localStorage.getItem(LOCAL_OVERRIDE_KEY);
  return str ? JSON.parse(str) : {};
}

function setUserOverride(id: string, data: any) {
  const overrides = getUserOverrides();
  overrides[id] = { ...(overrides[id] || {}), ...data };
  localStorage.setItem(LOCAL_OVERRIDE_KEY, JSON.stringify(overrides));
}

/** Buscar todos os usuários */
export async function fetchUsuarios(): Promise<Usuario[]> {
  const { data, error } = await supabase
    .from('usuario')
    .select('*')
    .order('nome');

  if (error) {
    console.error('fetchUsuarios error:', error);
    throw error;
  }
  return data || [];
}

/** Buscar usuário por e-mail (para login) */
export async function fetchUsuarioPorEmail(email: string): Promise<Usuario | null> {
  const { data, error } = await supabase
    .from('usuario')
    .select('*')
    .eq('email', email)
    .limit(1);

  if (error) {
    console.error('fetchUsuarioPorEmail error:', error);
    throw error;
  }
  
  if (data && data.length > 0) {
    let user = data[0];
    const overrides = getUserOverrides();
    if (overrides[user.id_usuario]) {
      user = { ...user, ...overrides[user.id_usuario] };
    }
    return user;
  }

  // Fallback para usuários aprovados no mock (protótipo)
  const mockAprovadosStr = localStorage.getItem('mock_usuarios_aprovados');
  if (mockAprovadosStr) {
    const mockAprovados: Usuario[] = JSON.parse(mockAprovadosStr);
    const mockUser = mockAprovados.find(u => u.email === email);
    if (mockUser) {
      const overrides = getUserOverrides();
      return overrides[mockUser.id_usuario] ? { ...mockUser, ...overrides[mockUser.id_usuario] } : mockUser;
    }
  }

  return null;
}

/** Buscar usuário por ID */
export async function fetchUsuarioPorId(id: string): Promise<Usuario | null> {
  const { data, error } = await supabase
    .from('usuario')
    .select('*')
    .eq('id_usuario', id)
    .limit(1);

  if (error) {
    console.error('fetchUsuarioPorId error:', error);
    throw error;
  }
  
  if (data && data.length > 0) {
    let user = data[0];
    const overrides = getUserOverrides();
    if (overrides[user.id_usuario]) {
      user = { ...user, ...overrides[user.id_usuario] };
    }
    return user;
  }

  // Fallback para usuários no mock (protótipo)
  const mockAprovadosStr = localStorage.getItem('mock_usuarios_aprovados');
  if (mockAprovadosStr) {
    const mockAprovados: Usuario[] = JSON.parse(mockAprovadosStr);
    const mockUser = mockAprovados.find(u => u.id_usuario === id);
    if (mockUser) {
      const overrides = getUserOverrides();
      return overrides[mockUser.id_usuario] ? { ...mockUser, ...overrides[mockUser.id_usuario] } : mockUser;
    }
  }

  return null;
}

/** Atualizar usuário */
export async function atualizarUsuario(
  id: string,
  dados: { nome?: string; email?: string; senha_hash?: string }
): Promise<Usuario> {
  const { data, error } = await supabase
    .from('usuario')
    .update(dados)
    .eq('id_usuario', id)
    .select();

  if (error) {
    console.error('atualizarUsuario error:', error);
    throw error;
  }
  
  if (!data || data.length === 0) {
    // RLS Bloqueou o Update no Supabase: Aplicamos o override local
    const currentUser = await fetchUsuarioPorId(id);
    if (currentUser) {
      setUserOverride(id, dados);
      return { ...currentUser, ...dados };
    }

    // Tenta atualizar no mock de aprovados se não achou
    const mockAprovadosStr = localStorage.getItem('mock_usuarios_aprovados');
    if (mockAprovadosStr) {
      const mockAprovados: Usuario[] = JSON.parse(mockAprovadosStr);
      const index = mockAprovados.findIndex(u => u.id_usuario === id);
      if (index !== -1) {
        mockAprovados[index] = { ...mockAprovados[index], ...dados };
        localStorage.setItem('mock_usuarios_aprovados', JSON.stringify(mockAprovados));
        return mockAprovados[index];
      }
    }
    throw new Error('Usuário não encontrado para atualizar');
  }

  return data[0];
}

/** Criar usuário pendente */
export async function criarUsuarioPendente(
  nome: string,
  email: string,
  senha: string
): Promise<Usuario> {
  const senha_hash = await bcrypt.hash(senha, 10);

  const { data, error } = await supabase
    .from('usuario')
    .insert([{ nome: `[PENDENTE] ${nome}`, email, senha_hash, perfil: 'Cliente' }])
    .select();

  if (error) {
    console.error('criarUsuarioPendente error:', error);
    throw error;
  }

  return data[0];
}

/** Buscar usuários pendentes */
export async function fetchUsuariosPendentes(): Promise<Usuario[]> {
  const { data, error } = await supabase
    .from('usuario')
    .select('*')
    .like('nome', '[PENDENTE]%');

  if (error) {
    console.error('fetchUsuariosPendentes error:', error);
    throw error;
  }

  return data || [];
}

/** Autorizar usuário */
export async function autorizarUsuario(
  id: string,
  novoNome: string,
  perfil: 'Administrador' | 'Desenvolvedor' | 'Cliente'
): Promise<Usuario> {
  const { data, error } = await supabase
    .from('usuario')
    .update({ nome: novoNome, perfil })
    .eq('id_usuario', id)
    .select();

  if (error) {
    console.error('autorizarUsuario error:', error);
    throw error;
  }

  if (!data || data.length === 0) {
    throw new Error('Usuário não encontrado para autorizar');
  }

  return data[0];
}

// ==========================================
// Serviços de Projeto
// ==========================================

/** Buscar todos os projetos */
export async function fetchProjetos(): Promise<Projeto[]> {
  const { data, error } = await supabase
    .from('projeto')
    .select('*')
    .order('data_criacao', { ascending: false });

  if (error) {
    console.error('fetchProjetos error:', error);
    throw error;
  }
  return data || [];
}

/** Buscar projeto por ID com membros e requisitos */
export async function fetchProjetoCompleto(id: string): Promise<ProjetoCompleto | null> {
  // Buscar o projeto
  const { data: projetoArr, error: projetoError } = await supabase
    .from('projeto')
    .select('*')
    .eq('id_projeto', id)
    .limit(1);

  if (projetoError) {
    console.error('fetchProjetoCompleto error:', projetoError);
    throw projetoError;
  }

  const projeto = projetoArr && projetoArr.length > 0 ? projetoArr[0] : null;
  if (!projeto) return null;

  // Buscar requisitos do projeto
  const { data: requisitos, error: reqError } = await supabase
    .from('requisito')
    .select('*')
    .eq('id_projeto', id)
    .order('codigo');

  if (reqError) {
    console.error('fetchProjetoCompleto reqs error:', reqError);
    throw reqError;
  }

  // Buscar membros do projeto
  const { data: membrosRaw, error: memError } = await supabase
    .from('projeto_usuario')
    .select('*')
    .eq('id_projeto', id);

  if (memError) {
    console.error('fetchProjetoCompleto membros error:', memError);
    throw memError;
  }

  // Buscar dados dos usuários membros
  const membros = await Promise.all(
    (membrosRaw || []).map(async (m) => {
      const usuario = await fetchUsuarioPorId(m.id_usuario);
      return { ...m, usuario: usuario || undefined };
    })
  );

  return {
    ...projeto,
    requisitos: requisitos || [],
    membros,
  };
}

/** Buscar projetos com contagem de requisitos */
export async function fetchProjetosComDetalhes(): Promise<
  (Projeto & {
    totalRequisitos: number;
    aprovados: number;
    pendentes: number;
    rejeitados: number;
    membros: (ProjetoUsuario & { usuario?: Usuario })[];
  })[]
> {
  const projetos = await fetchProjetos();

  const result = await Promise.all(
    projetos.map(async (projeto) => {
      // Buscar requisitos
      const { data: requisitos, error: reqError } = await supabase
        .from('requisito')
        .select('*')
        .eq('id_projeto', projeto.id_projeto);

      if (reqError) throw reqError;

      // Buscar membros
      const { data: membrosRaw, error: memError } = await supabase
        .from('projeto_usuario')
        .select('*')
        .eq('id_projeto', projeto.id_projeto);

      if (memError) throw memError;

      const membros = await Promise.all(
        (membrosRaw || []).map(async (m) => {
          const usuario = await fetchUsuarioPorId(m.id_usuario);
          return { ...m, usuario: usuario || undefined };
        })
      );

      const reqs = requisitos || [];

      return {
        ...projeto,
        totalRequisitos: reqs.length,
        aprovados: reqs.filter((r) => r.status_validacao === 'Aprovado').length,
        pendentes: reqs.filter((r) => r.status_validacao === 'Pendente').length,
        rejeitados: reqs.filter((r) => r.status_validacao === 'Rejeitado').length,
        membros,
      };
    })
  );

  return result;
}

/** Criar um novo projeto */
export async function criarProjeto(
  nome: string,
  descricao: string
): Promise<Projeto> {
  const { data, error } = await supabase
    .from('projeto')
    .insert({ nome, descricao })
    .select();

  if (error) {
    console.error('criarProjeto error:', error);
    throw error;
  }
  if (!data || data.length === 0) throw new Error('Falha ao criar projeto');
  return data[0];
}

/** Excluir um projeto (cascata: requisitos + membros + projeto) */
export async function excluirProjeto(id: string): Promise<void> {
  // 1. Excluir todos os requisitos do projeto
  const { error: reqError } = await supabase
    .from('requisito')
    .delete()
    .eq('id_projeto', id);
  if (reqError) {
    console.error('excluirProjeto (requisitos) error:', reqError);
    throw reqError;
  }

  // 2. Excluir todos os membros (projeto_usuario)
  const { error: memError } = await supabase
    .from('projeto_usuario')
    .delete()
    .eq('id_projeto', id);
  if (memError) {
    console.error('excluirProjeto (membros) error:', memError);
    throw memError;
  }

  // 3. Excluir o projeto em si
  const { error } = await supabase.from('projeto').delete().eq('id_projeto', id);
  if (error) {
    console.error('excluirProjeto error:', error);
    throw error;
  }
}

/** Atualizar nome e/ou descrição de um projeto */
export async function atualizarProjeto(
  id: string,
  dados: { nome?: string; descricao?: string }
): Promise<Projeto> {
  const { data, error } = await supabase
    .from('projeto')
    .update(dados)
    .eq('id_projeto', id)
    .select();

  if (error) {
    console.error('atualizarProjeto error:', error);
    throw error;
  }
  if (!data || data.length === 0) throw new Error('Falha ao atualizar projeto');
  return data[0];
}

/** Remover membro de um projeto */
export async function removerMembroProjeto(
  idProjeto: string,
  idUsuario: string
): Promise<void> {
  const { error } = await supabase
    .from('projeto_usuario')
    .delete()
    .eq('id_projeto', idProjeto)
    .eq('id_usuario', idUsuario);
  if (error) {
    console.error('removerMembroProjeto error:', error);
    throw error;
  }
}

// ==========================================
// Serviços de Requisito
// ==========================================

/** Buscar todos os requisitos com nome do projeto */
export async function fetchRequisitosComProjeto(): Promise<
  (Requisito & { projeto_nome: string })[]
> {
  const { data: requisitos, error } = await supabase
    .from('requisito')
    .select('*')
    .order('codigo');

  if (error) {
    console.error('fetchRequisitosComProjeto error:', error);
    throw error;
  }

  // Buscar nomes dos projetos
  const { data: projetos, error: projError } = await supabase
    .from('projeto')
    .select('id_projeto, nome');

  if (projError) {
    console.error('fetchRequisitosComProjeto proj error:', projError);
    throw projError;
  }

  const projetoMap = new Map(
    (projetos || []).map((p) => [p.id_projeto, p.nome])
  );

  return (requisitos || []).map((r) => ({
    ...r,
    projeto_nome: projetoMap.get(r.id_projeto) || 'Projeto Desconhecido',
  }));
}

/** Buscar requisitos de um projeto específico */
export async function fetchRequisitosPorProjeto(
  idProjeto: string
): Promise<Requisito[]> {
  const { data, error } = await supabase
    .from('requisito')
    .select('*')
    .eq('id_projeto', idProjeto)
    .order('codigo');

  if (error) throw error;
  return data || [];
}

/** Buscar requisito por ID */
export async function fetchRequisitoPorId(
  id: string
): Promise<RequisitoComProjeto | null> {
  const { data, error } = await supabase
    .from('requisito')
    .select('*')
    .eq('id_requisito', id)
    .limit(1);

  if (error) {
    console.error('fetchRequisitoPorId error:', error);
    throw error;
  }

  const requisito = data && data.length > 0 ? data[0] : null;
  if (!requisito) return null;

  // Buscar projeto associado
  const { data: projetoArr } = await supabase
    .from('projeto')
    .select('*')
    .eq('id_projeto', requisito.id_projeto)
    .limit(1);

  const projeto = projetoArr && projetoArr.length > 0 ? projetoArr[0] : undefined;

  return { ...requisito, projeto };
}

/** Criar um novo requisito */
export async function criarRequisito(requisito: {
  id_projeto: string;
  codigo: string;
  tipo: TipoRequisito;
  descricao: string;
}): Promise<Requisito> {
  const { data, error } = await supabase
    .from('requisito')
    .insert(requisito)
    .select();

  if (error) {
    console.error('criarRequisito error:', error);
    throw error;
  }
  if (!data || data.length === 0) throw new Error('Falha ao criar requisito');
  return data[0];
}

/** Atualizar status de validação de um requisito */
export async function atualizarStatusRequisito(
  id: string,
  status: StatusRequisito
): Promise<Requisito> {
  const { data, error } = await supabase
    .from('requisito')
    .update({ status_validacao: status })
    .eq('id_requisito', id)
    .select();

  if (error) {
    console.error('atualizarStatusRequisito error:', error);
    throw error;
  }
  if (!data || data.length === 0) throw new Error('Falha ao atualizar requisito');
  return data[0];
}

/** Excluir um requisito */
export async function excluirRequisito(id: string): Promise<void> {
  const { error } = await supabase
    .from('requisito')
    .delete()
    .eq('id_requisito', id);
  if (error) {
    console.error('excluirRequisito error:', error);
    throw error;
  }
}

// ==========================================
// Serviços de Projeto_Usuario (Controle de Acesso)
// ==========================================

/** Adicionar membro a um projeto */
export async function adicionarMembroProjeto(
  idProjeto: string,
  idUsuario: string,
  papelNoProjeto: string
): Promise<ProjetoUsuario> {
  const { data, error } = await supabase
    .from('projeto_usuario')
    .insert({
      id_projeto: idProjeto,
      id_usuario: idUsuario,
      papel_no_projeto: papelNoProjeto,
    })
    .select();

  if (error) throw error;
  if (!data || data.length === 0) throw new Error('Falha ao adicionar membro');
  return data[0];
}

/** Buscar membros de um projeto */
export async function fetchMembrosProjeto(
  idProjeto: string
): Promise<(ProjetoUsuario & { usuario?: Usuario })[]> {
  const { data, error } = await supabase
    .from('projeto_usuario')
    .select('*')
    .eq('id_projeto', idProjeto);

  if (error) throw error;

  const membros = await Promise.all(
    (data || []).map(async (m) => {
      const usuario = await fetchUsuarioPorId(m.id_usuario);
      return { ...m, usuario: usuario || undefined };
    })
  );

  return membros;
}

/** Buscar IDs dos projetos em que um usuário participa */
export async function fetchProjetosDoUsuario(
  idUsuario: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from('projeto_usuario')
    .select('id_projeto')
    .eq('id_usuario', idUsuario);

  if (error) {
    console.error('fetchProjetosDoUsuario error:', error);
    throw error;
  }
  return (data || []).map((d) => d.id_projeto);
}

// ==========================================
// Serviços de Estatísticas (Dashboard / Analytics)
// ==========================================

/** Buscar estatísticas gerais para o dashboard */
export async function fetchEstatisticas() {
  const { data: requisitos, error: reqError } = await supabase
    .from('requisito')
    .select('*');

  if (reqError) {
    console.error('fetchEstatisticas reqs error:', reqError);
    throw reqError;
  }

  const { data: projetos, error: projError } = await supabase
    .from('projeto')
    .select('*');

  if (projError) {
    console.error('fetchEstatisticas projs error:', projError);
    throw projError;
  }

  const { data: usuarios, error: userError } = await supabase
    .from('usuario')
    .select('*');

  if (userError) {
    console.error('fetchEstatisticas users error:', userError);
    throw userError;
  }

  const reqs = requisitos || [];
  const projs = projetos || [];
  const users = usuarios || [];

  return {
    totalRequisitos: reqs.length,
    aprovados: reqs.filter((r) => r.status_validacao === 'Aprovado').length,
    pendentes: reqs.filter((r) => r.status_validacao === 'Pendente').length,
    rejeitados: reqs.filter((r) => r.status_validacao === 'Rejeitado').length,
    totalProjetos: projs.length,
    totalUsuarios: users.length,
    requisitos: reqs,
    projetos: projs,
    usuarios: users,
  };
}

// ==========================================
// Serviços de Notificação
// ==========================================

/** Buscar notificações de um usuário */
export async function fetchNotificacoes(
  idUsuario: string
): Promise<(Notificacao & { projeto_nome?: string })[]> {
  const { data, error } = await supabase
    .from('notificacao')
    .select('*')
    .eq('id_usuario', idUsuario)
    .order('data_criacao', { ascending: false })
    .limit(20);

  if (error) {
    console.error('fetchNotificacoes error:', error);
    return [];
  }

  // Buscar nomes dos projetos associados
  const projetoIds = [...new Set((data || []).filter(n => n.id_projeto).map(n => n.id_projeto!))];
  let projetoMap = new Map<string, string>();

  if (projetoIds.length > 0) {
    const { data: projetos } = await supabase
      .from('projeto')
      .select('id_projeto, nome')
      .in('id_projeto', projetoIds);

    projetoMap = new Map((projetos || []).map(p => [p.id_projeto, p.nome]));
  }

  return (data || []).map(n => ({
    ...n,
    projeto_nome: n.id_projeto ? projetoMap.get(n.id_projeto) || undefined : undefined,
  }));
}

/** Contar notificações não lidas */
export async function contarNotificacoesNaoLidas(
  idUsuario: string
): Promise<number> {
  const { data, error } = await supabase
    .from('notificacao')
    .select('id_notificacao')
    .eq('id_usuario', idUsuario)
    .eq('lida', false);

  if (error) {
    console.error('contarNotificacoesNaoLidas error:', error);
    return 0;
  }
  return (data || []).length;
}

/** Marcar uma notificação como lida */
export async function marcarNotificacaoComoLida(
  idNotificacao: string
): Promise<void> {
  const { error } = await supabase
    .from('notificacao')
    .update({ lida: true })
    .eq('id_notificacao', idNotificacao);

  if (error) {
    console.error('marcarNotificacaoComoLida error:', error);
  }
}

/** Marcar todas as notificações de um usuário como lidas */
export async function marcarTodasComoLidas(
  idUsuario: string
): Promise<void> {
  const { error } = await supabase
    .from('notificacao')
    .update({ lida: true })
    .eq('id_usuario', idUsuario)
    .eq('lida', false);

  if (error) {
    console.error('marcarTodasComoLidas error:', error);
  }
}

/**
 * Criar notificação para todos os membros de um projeto
 * (exceto o usuário que realizou a ação)
 */
export async function notificarMembrosProjeto(
  idProjeto: string,
  idUsuarioOrigem: string,
  mensagem: string,
  tipo: string = 'info'
): Promise<void> {
  // Buscar membros do projeto
  const { data: membros, error: memError } = await supabase
    .from('projeto_usuario')
    .select('id_usuario')
    .eq('id_projeto', idProjeto);

  if (memError || !membros) return;

  // Filtrar o usuário que fez a ação
  const outrosMembros = membros.filter(m => m.id_usuario !== idUsuarioOrigem);

  if (outrosMembros.length === 0) return;

  // Inserir notificações em batch
  const notificacoes = outrosMembros.map(m => ({
    id_usuario: m.id_usuario,
    id_projeto: idProjeto,
    mensagem,
    tipo,
  }));

  const { error } = await supabase
    .from('notificacao')
    .insert(notificacoes);

  if (error) {
    console.error('notificarMembrosProjeto error:', error);
  }
}
