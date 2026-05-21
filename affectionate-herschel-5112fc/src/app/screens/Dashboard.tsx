import { useState, useEffect } from "react";
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  ArrowUpRight,
  Loader2,
  Plus,
  FolderOpen,
  Activity,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Link } from "react-router";
import { CreateRequirementModal } from "../components/CreateRequirementModal";
import { fetchEstatisticas } from "../lib/api";
import type { Requisito, Projeto } from "../lib/types";

const statusConfig: Record<string, { label: string; dot: string; badge: string }> = {
  Aprovado: {
    label: "Aprovado",
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
  },
  Pendente: {
    label: "Pendente",
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
  },
  Rejeitado: {
    label: "Rejeitado",
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800",
  },
};

export function Dashboard() {
  const [isCreateRequirementModalOpen, setIsCreateRequirementModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalRequisitos: 0,
    aprovados: 0,
    pendentes: 0,
    rejeitados: 0,
    totalProjetos: 0,
    totalUsuarios: 0,
  });
  const [requisitos, setRequisitos] = useState<(Requisito & { projeto_nome?: string })[]>([]);
  const [projetos, setProjetos] = useState<(Projeto & { totalReqs: number; aprovadosReqs: number })[]>([]);

  const userDataStr = localStorage.getItem("scopemaster_user");
  const userData = userDataStr ? JSON.parse(userDataStr) : null;
  const firstName = userData?.name?.split(" ")?.[0] || "usuário";

  const carregarDados = async () => {
    try {
      setLoading(true);
      const data = await fetchEstatisticas();
      setStats({
        totalRequisitos: data.totalRequisitos,
        aprovados: data.aprovados,
        pendentes: data.pendentes,
        rejeitados: data.rejeitados,
        totalProjetos: data.totalProjetos,
        totalUsuarios: data.totalUsuarios,
      });
      const projetoMap = new Map(data.projetos.map((p) => [p.id_projeto, p.nome]));
      setRequisitos(
        data.requisitos.map((r) => ({
          ...r,
          projeto_nome: projetoMap.get(r.id_projeto) || "Desconhecido",
        }))
      );
      setProjetos(
        data.projetos.map((p) => {
          const reqs = data.requisitos.filter((r) => r.id_projeto === p.id_projeto);
          return {
            ...p,
            totalReqs: reqs.length,
            aprovadosReqs: reqs.filter((r) => r.status_validacao === "Aprovado").length,
          };
        })
      );
    } catch (err) {
      console.error("Erro ao carregar dados do dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <span className="text-sm text-muted-foreground">Carregando...</span>
      </div>
    );
  }

  const statCards = [
    {
      name: "Total de Requisitos",
      value: stats.totalRequisitos,
      icon: FileText,
      iconBg: "bg-indigo-50 dark:bg-indigo-900/30",
      iconColor: "text-indigo-600 dark:text-indigo-400",
      accent: "border-t-indigo-500",
    },
    {
      name: "Aprovados",
      value: stats.aprovados,
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 dark:bg-emerald-900/30",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      accent: "border-t-emerald-500",
    },
    {
      name: "Pendentes",
      value: stats.pendentes,
      icon: Clock,
      iconBg: "bg-amber-50 dark:bg-amber-900/30",
      iconColor: "text-amber-600 dark:text-amber-400",
      accent: "border-t-amber-500",
    },
    {
      name: "Rejeitados",
      value: stats.rejeitados,
      icon: AlertCircle,
      iconBg: "bg-rose-50 dark:bg-rose-900/30",
      iconColor: "text-rose-600 dark:text-rose-400",
      accent: "border-t-rose-500",
    },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Welcome Banner — dark, clean, premium */}
      <div className="relative overflow-hidden rounded-2xl bg-slate-900 dark:bg-slate-950 p-5 sm:p-8">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at top right, rgba(99,102,241,0.18) 0%, transparent 65%)",
          }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest mb-2">
              ScopeMaster
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              Olá, {firstName}
            </h1>
            <p className="text-slate-400 text-sm mt-1.5">
              {stats.totalProjetos > 0
                ? `${stats.totalProjetos} projeto${stats.totalProjetos > 1 ? "s" : ""} ativo${stats.totalProjetos > 1 ? "s" : ""} · ${stats.pendentes} pendente${stats.pendentes !== 1 ? "s" : ""} de revisão`
                : "Bem-vindo. Crie seu primeiro projeto para começar."}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-slate-300 hover:text-white hover:bg-white/10 border border-white/10 h-9 px-4"
            >
              <Link to="/analytics">
                <TrendingUp className="h-4 w-4 sm:mr-1.5" />
                <span className="hidden sm:inline text-sm">Relatórios</span>
              </Link>
            </Button>
            <Button
              size="sm"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-9 px-4 shadow-lg shadow-indigo-900/40"
              onClick={() => setIsCreateRequirementModalOpen(true)}
            >
              <Plus className="h-4 w-4 sm:mr-1.5" />
              <span className="hidden sm:inline text-sm">Novo Requisito</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Stat Cards — clean white, sem gradiente colorido */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className={`bg-card rounded-2xl border border-border border-t-2 ${stat.accent} p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow`}
            >
              <div className={`inline-flex rounded-xl p-2 ${stat.iconBg} mb-3`}>
                <Icon className={`h-4 w-4 ${stat.iconColor}`} />
              </div>
              <div className="text-2xl sm:text-3xl font-bold text-foreground">{stat.value}</div>
              <div className="text-xs sm:text-sm text-muted-foreground mt-0.5 leading-snug">
                {stat.name}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom grid */}
      <div className="grid gap-4 lg:grid-cols-5">
        {/* Requisitos Recentes */}
        <Card className="lg:col-span-3 border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3 pt-5 px-5">
            <div>
              <CardTitle className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2">
                <Activity className="h-4 w-4 text-indigo-500 flex-shrink-0" />
                Requisitos Recentes
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">Últimas atualizações</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 h-8 px-3 -mr-2"
            >
              <Link to="/requirements" className="flex items-center gap-1 text-xs font-semibold">
                Ver todos
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-4 sm:px-5 pb-5">
            {requisitos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl p-4 mb-3">
                  <FileText className="h-7 w-7 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-foreground">Nenhum requisito</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Clique em "Novo Requisito" para começar
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {requisitos.slice(0, 5).map((req) => {
                  const cfg = statusConfig[req.status_validacao];
                  return (
                    <Link
                      key={req.id_requisito}
                      to={`/requirements/${req.id_requisito}`}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
                    >
                      <div className={`w-1 self-stretch min-h-[40px] rounded-full flex-shrink-0 ${cfg?.dot ?? "bg-slate-300"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex-shrink-0">
                            {req.codigo}
                          </span>
                          <span className="text-[10px] px-1.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 font-semibold flex-shrink-0">
                            {req.tipo === "Funcional" ? "RF" : "RNF"}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-foreground truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {req.descricao}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{req.projeto_nome}</p>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] px-2 py-0.5 flex-shrink-0 font-medium ${cfg?.badge ?? ""}`}
                      >
                        {req.status_validacao}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Projetos Ativos */}
        <Card className="lg:col-span-2 border-border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3 pt-5 px-5">
            <div>
              <CardTitle className="text-sm sm:text-base font-semibold text-foreground">
                Projetos Ativos
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {projetos.length} projeto{projetos.length !== 1 ? "s" : ""}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 h-8 px-3 -mr-2"
            >
              <Link to="/projects" className="flex items-center gap-1 text-xs font-semibold">
                Ver todos
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            {projetos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl p-4 mb-3">
                  <FolderOpen className="h-7 w-7 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-foreground">Nenhum projeto</p>
              </div>
            ) : (
              <div className="space-y-4">
                {projetos.map((projeto) => {
                  const progress =
                    projeto.totalReqs > 0
                      ? Math.round((projeto.aprovadosReqs / projeto.totalReqs) * 100)
                      : 0;
                  return (
                    <Link key={projeto.id_projeto} to={`/projects/${projeto.id_projeto}`} className="block group">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm font-semibold text-foreground truncate pr-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                          {projeto.nome}
                        </p>
                        <span className="text-xs font-bold text-foreground flex-shrink-0">
                          {progress}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 dark:bg-indigo-500 rounded-full transition-all duration-700"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {projeto.totalReqs} requisito{projeto.totalReqs !== 1 ? "s" : ""}
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CreateRequirementModal
        open={isCreateRequirementModalOpen}
        onOpenChange={(open) => {
          setIsCreateRequirementModalOpen(open);
          if (!open) carregarDados();
        }}
      />
    </div>
  );
}
