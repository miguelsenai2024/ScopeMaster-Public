import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Plus,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  Users,
  FileText,
  TrendingUp,
  Calendar,
  Loader2,
  Eye,
  Pencil,
  Trash2,
  UserCheck,
  FolderKanban,
} from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "../components/ui/avatar";
import { CreateProjectModal } from "../components/CreateProjectModal";
import { EditProjectModal } from "../components/EditProjectModal";
import { ConfirmDeleteDialog } from "../components/ConfirmDeleteDialog";
import {
  fetchProjetosComDetalhes,
  excluirProjeto,
  notificarMembrosProjeto,
  fetchProjetosDoUsuario,
} from "../lib/api";

interface ProjetoListItem {
  id_projeto: string;
  nome: string;
  descricao: string | null;
  data_criacao: string;
  totalRequisitos: number;
  aprovados: number;
  pendentes: number;
  rejeitados: number;
  membros: {
    id_projeto: string;
    id_usuario: string;
    papel_no_projeto: string;
    usuario?: { id_usuario: string; nome: string; email: string; perfil: string };
  }[];
}

export function Projects() {
  const navigate = useNavigate();
  const [view, setView] = useState<"grid" | "list">("grid");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjetoListItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyMine, setShowOnlyMine] = useState(false);
  const [myProjectIds, setMyProjectIds] = useState<string[]>([]);
  const [editProject, setEditProject] = useState<ProjetoListItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deleteProject, setDeleteProject] = useState<ProjetoListItem | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const userDataString = localStorage.getItem("scopemaster_user");
  const userData = userDataString ? JSON.parse(userDataString) : null;
  const currentUserId = userData?.id || "";
  const currentUserName = userData?.name || "Alguém";
  const currentUserRole = userData?.role || "";
  const isCliente = currentUserRole === "Cliente";
  const isDesenvolvedor = currentUserRole === "Desenvolvedor";
  const isAdmin = currentUserRole === "Administrador";

  const carregarProjetos = async () => {
    try {
      setLoading(true);
      const data = await fetchProjetosComDetalhes();
      setProjects(data);
    } catch (err) {
      console.error("Erro ao carregar projetos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarProjetos();
    if (currentUserId) {
      fetchProjetosDoUsuario(currentUserId).then(setMyProjectIds).catch(console.error);
    }
    if (isCliente || isDesenvolvedor) setShowOnlyMine(true);
  }, []);

  const handleExcluir = async () => {
    if (!deleteProject) return;
    await notificarMembrosProjeto(
      deleteProject.id_projeto,
      currentUserId,
      `${currentUserName} excluiu o projeto "${deleteProject.nome}".`,
      "projeto_excluido"
    );
    await excluirProjeto(deleteProject.id_projeto);
    carregarProjetos();
  };

  const filteredProjects = projects.filter((p) => {
    const matchesSearch = p.nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesParticipation = showOnlyMine ? myProjectIds.includes(p.id_projeto) : true;
    return matchesSearch && matchesParticipation;
  });

  const getInitials = (nome: string) =>
    nome.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  const getProgress = (p: ProjetoListItem) =>
    p.totalRequisitos > 0 ? Math.round((p.aprovados / p.totalRequisitos) * 100) : 0;

  const totalReqs = projects.reduce((acc, p) => acc + p.totalRequisitos, 0);
  const totalMembros = new Set(projects.flatMap((p) => p.membros.map((m) => m.id_usuario))).size;
  const avgProgress =
    projects.length > 0
      ? Math.round(projects.reduce((acc, p) => acc + getProgress(p), 0) / projects.length)
      : 0;

  const renderDropdown = (project: ProjetoListItem, light = false) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="icon"
          className={`h-8 w-8 ${light ? "text-white/70 hover:text-white hover:bg-white/15" : "text-muted-foreground hover:bg-muted"}`}
        >
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project.id_projeto}`); }}
          className="cursor-pointer text-indigo-600 focus:text-indigo-700 focus:bg-indigo-50"
        >
          <Eye className="mr-2 h-4 w-4" /> Visualizar
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={(e) => { e.stopPropagation(); setEditProject(project); setIsEditModalOpen(true); }}
          className="cursor-pointer text-amber-600 focus:text-amber-700 focus:bg-amber-50"
        >
          <Pencil className="mr-2 h-4 w-4" /> Editar
        </DropdownMenuItem>
        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={(e) => { e.stopPropagation(); setDeleteProject(project); setIsDeleteDialogOpen(true); }}
              className="cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
            >
              <Trash2 className="mr-2 h-4 w-4" /> Excluir
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <span className="text-sm text-muted-foreground">Carregando projetos...</span>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 dark:bg-slate-950 p-5 sm:p-8">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at bottom left, rgba(99,102,241,0.15) 0%, transparent 60%)",
          }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest mb-2">
              Gestão de Projetos
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Projetos</h1>
            <p className="text-slate-400 text-sm mt-1">
              Gerencie e acompanhe todos os seus projetos
            </p>
          </div>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-9 px-5 shadow-lg shadow-indigo-900/40 flex-shrink-0 self-start sm:self-auto"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Novo Projeto
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Projetos", value: projects.length, icon: FolderKanban, iconBg: "bg-indigo-50 dark:bg-indigo-900/30", iconColor: "text-indigo-600 dark:text-indigo-400", accent: "border-t-indigo-500" },
          { label: "Requisitos", value: totalReqs, icon: FileText, iconBg: "bg-slate-100 dark:bg-slate-700/50", iconColor: "text-slate-600 dark:text-slate-400", accent: "border-t-slate-400" },
          { label: "Membros", value: totalMembros, icon: Users, iconBg: "bg-emerald-50 dark:bg-emerald-900/30", iconColor: "text-emerald-600 dark:text-emerald-400", accent: "border-t-emerald-500" },
          { label: "Aprovação Média", value: `${avgProgress}%`, icon: TrendingUp, iconBg: "bg-amber-50 dark:bg-amber-900/30", iconColor: "text-amber-600 dark:text-amber-400", accent: "border-t-amber-500" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`bg-card rounded-2xl border border-border border-t-2 ${s.accent} p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow`}>
              <div className={`inline-flex rounded-xl p-2 ${s.iconBg} mb-3`}>
                <Icon className={`h-4 w-4 ${s.iconColor}`} />
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-foreground">{s.value}</div>
              <div className="text-xs sm:text-sm text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar projetos..."
            className="pl-10 h-9 rounded-xl bg-background border-border"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button
              variant={showOnlyMine ? "default" : "outline"}
              size="sm"
              onClick={() => setShowOnlyMine(!showOnlyMine)}
              className={`h-9 rounded-xl ${showOnlyMine ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}`}
            >
              <UserCheck className="mr-1.5 h-4 w-4" />
              Meus Projetos
            </Button>
          )}
          <div className="flex items-center border border-border rounded-xl overflow-hidden ml-auto sm:ml-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setView("grid")}
              className={`h-9 w-9 rounded-none ${view === "grid" ? "bg-indigo-600 text-white hover:bg-indigo-700" : "hover:bg-muted"}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setView("list")}
              className={`h-9 w-9 rounded-none ${view === "list" ? "bg-indigo-600 text-white hover:bg-indigo-700" : "hover:bg-muted"}`}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground -mt-1">
        {filteredProjects.length} projeto{filteredProjects.length !== 1 ? "s" : ""}
      </p>

      {/* Empty state */}
      {filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-slate-100 dark:bg-slate-800 rounded-3xl p-6 mb-4">
            <FolderKanban className="h-9 w-9 text-slate-400" />
          </div>
          <p className="text-base font-semibold text-foreground">Nenhum projeto encontrado</p>
          <p className="text-sm text-muted-foreground mt-1">
            {searchTerm ? "Tente buscar com outro termo" : 'Clique em "Novo Projeto" para criar'}
          </p>
        </div>
      ) : view === "grid" ? (
        /* Grid view */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const progress = getProgress(project);
            return (
              <div
                key={project.id_projeto}
                className="group bg-card rounded-2xl border border-border shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden"
                onClick={() => navigate(`/projects/${project.id_projeto}`)}
              >
                {/* Header com barra indigo — UMA única cor */}
                <div className="relative bg-slate-900 dark:bg-slate-800 px-5 pt-5 pb-6">
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: "radial-gradient(circle at top right, rgba(99,102,241,0.15), transparent 60%)" }}
                  />
                  <div className="relative flex items-start justify-between">
                    <div className="bg-indigo-600/20 rounded-xl p-2.5">
                      <FolderKanban className="h-5 w-5 text-indigo-400" />
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      {renderDropdown(project, true)}
                    </div>
                  </div>
                  <div className="relative mt-3">
                    <h3 className="text-white font-bold text-sm sm:text-base leading-snug">{project.nome}</h3>
                    <p className="text-slate-400 text-xs mt-1 line-clamp-1">
                      {project.descricao || "Sem descrição"}
                    </p>
                  </div>
                </div>

                {/* Body */}
                <div className="px-5 pt-4 pb-5 space-y-4">
                  {/* Progress */}
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-muted-foreground">Aprovação</span>
                      <span className="font-bold text-foreground">{progress}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-700"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Status chips */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {project.aprovados}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {project.pendentes}
                    </span>
                    {project.rejeitados > 0 && (
                      <span className="flex items-center gap-1 text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        {project.rejeitados}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {project.totalRequisitos} req
                    </span>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <div className="flex -space-x-1.5">
                      {project.membros.slice(0, 4).map((member, i) => (
                        <Avatar key={i} className="h-6 w-6 border-2 border-card">
                          <AvatarFallback className="text-[9px] font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300">
                            {member.usuario ? getInitials(member.usuario.nome) : "?"}
                          </AvatarFallback>
                        </Avatar>
                      ))}
                      {project.membros.length > 4 && (
                        <div className="h-6 w-6 rounded-full bg-muted border-2 border-card flex items-center justify-center text-[9px] font-bold text-muted-foreground">
                          +{project.membros.length - 4}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {new Date(project.data_criacao).toLocaleDateString("pt-BR", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List view */
        <Card className="border-border shadow-sm overflow-hidden">
          <div className="divide-y divide-border">
            {filteredProjects.map((project) => {
              const progress = getProgress(project);
              return (
                <div
                  key={project.id_projeto}
                  className="flex items-center gap-4 px-4 sm:px-5 py-4 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
                  onClick={() => navigate(`/projects/${project.id_projeto}`)}
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-600/10 dark:bg-indigo-900/40 flex items-center justify-center flex-shrink-0">
                    <FolderKanban className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                      {project.nome}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 mt-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {project.totalRequisitos} req
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {project.membros.length} membros
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {new Date(project.data_criacao).toLocaleDateString("pt-BR")}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="hidden sm:block w-24 text-right">
                      <span className="text-sm font-bold text-foreground">{progress}%</span>
                      <div className="h-1 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>{renderDropdown(project)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Modals */}
      <CreateProjectModal
        open={isCreateModalOpen}
        onOpenChange={(open) => { setIsCreateModalOpen(open); if (!open) carregarProjetos(); }}
      />
      <EditProjectModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        project={editProject}
        onSaved={carregarProjetos}
      />
      {isAdmin && (
        <ConfirmDeleteDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
          title="Excluir Projeto"
          description={
            deleteProject
              ? `Tem certeza que deseja excluir "${deleteProject.nome}"? Esta ação não pode ser desfeita.`
              : ""
          }
          onConfirm={handleExcluir}
        />
      )}
    </div>
  );
}
