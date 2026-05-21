import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Loader2,
  UserCheck,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronRight,
} from "lucide-react";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Link } from "react-router";
import { CreateRequirementModal } from "../components/CreateRequirementModal";
import { fetchRequisitosComProjeto, excluirRequisito, fetchProjetosDoUsuario } from "../lib/api";
import type { Requisito } from "../lib/types";

const statusConfig: Record<string, { icon: typeof CheckCircle2; dot: string; badge: string; border: string }> = {
  Aprovado: {
    icon: CheckCircle2,
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800",
    border: "border-l-emerald-500",
  },
  Pendente: {
    icon: Clock,
    dot: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800",
    border: "border-l-amber-500",
  },
  Rejeitado: {
    icon: XCircle,
    dot: "bg-rose-500",
    badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800",
    border: "border-l-rose-500",
  },
};

type RequisitoComProjeto = Requisito & { projeto_nome: string };

export function Requirements() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [requirements, setRequirements] = useState<RequisitoComProjeto[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [tipoFilter, setTipoFilter] = useState("all");
  const [showOnlyMine, setShowOnlyMine] = useState(false);
  const [myProjectIds, setMyProjectIds] = useState<string[]>([]);

  const userDataString = localStorage.getItem("scopemaster_user");
  const userData = userDataString ? JSON.parse(userDataString) : null;
  const currentUserId = userData?.id || "";
  const currentUserRole = userData?.role || "";
  const isCliente = currentUserRole === "Cliente";

  const carregarRequisitos = async () => {
    try {
      setLoading(true);
      const data = await fetchRequisitosComProjeto();
      setRequirements(data);
    } catch (err) {
      console.error("Erro ao carregar requisitos:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarRequisitos();
    if (currentUserId) {
      fetchProjetosDoUsuario(currentUserId).then(setMyProjectIds).catch(console.error);
    }
    if (isCliente) setShowOnlyMine(true);
  }, []);

  const filteredRequirements = requirements.filter((req) => {
    const matchesSearch =
      req.descricao.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      req.projeto_nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || req.status_validacao === statusFilter;
    const matchesTipo = tipoFilter === "all" || req.tipo === tipoFilter;
    const matchesParticipation = showOnlyMine ? myProjectIds.includes(req.id_projeto) : true;
    return matchesSearch && matchesStatus && matchesTipo && matchesParticipation;
  });

  const counts = {
    aprovados: requirements.filter((r) => r.status_validacao === "Aprovado").length,
    pendentes: requirements.filter((r) => r.status_validacao === "Pendente").length,
    rejeitados: requirements.filter((r) => r.status_validacao === "Rejeitado").length,
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
        <span className="text-sm text-muted-foreground">Carregando...</span>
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
              "radial-gradient(ellipse at top left, rgba(99,102,241,0.18) 0%, transparent 60%)",
          }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-indigo-400 text-xs font-semibold uppercase tracking-widest mb-2">
              Rastreamento
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Requisitos</h1>
            <p className="text-slate-400 text-sm mt-1">
              Gerencie todos os requisitos dos projetos
            </p>
          </div>
          <Button
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-9 px-5 shadow-lg shadow-indigo-900/40 flex-shrink-0 self-start sm:self-auto"
            onClick={() => setIsCreateModalOpen(true)}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Novo Requisito
          </Button>
        </div>
      </div>

      {/* Status summary — 3 cards simples */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Aprovados", value: counts.aprovados, iconBg: "bg-emerald-50 dark:bg-emerald-900/30", iconColor: "text-emerald-600 dark:text-emerald-400", icon: CheckCircle2, accent: "border-t-emerald-500" },
          { label: "Pendentes", value: counts.pendentes, iconBg: "bg-amber-50 dark:bg-amber-900/30", iconColor: "text-amber-600 dark:text-amber-400", icon: Clock, accent: "border-t-amber-500" },
          { label: "Rejeitados", value: counts.rejeitados, iconBg: "bg-rose-50 dark:bg-rose-900/30", iconColor: "text-rose-600 dark:text-rose-400", icon: XCircle, accent: "border-t-rose-500" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className={`bg-card rounded-2xl border border-border border-t-2 ${s.accent} p-4 shadow-sm`}>
              <div className={`inline-flex rounded-xl p-1.5 ${s.iconBg} mb-2`}>
                <Icon className={`h-3.5 w-3.5 ${s.iconColor}`} />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-foreground">{s.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{s.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar por código, descrição ou projeto..."
            className="pl-10 h-9 rounded-xl bg-background border-border w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36 bg-background border-border h-9 rounded-xl text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="Pendente">Pendente</SelectItem>
              <SelectItem value="Aprovado">Aprovado</SelectItem>
              <SelectItem value="Rejeitado">Rejeitado</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tipoFilter} onValueChange={setTipoFilter}>
            <SelectTrigger className="w-36 bg-background border-border h-9 rounded-xl text-sm">
              <SelectValue placeholder="Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              <SelectItem value="Funcional">Funcional (RF)</SelectItem>
              <SelectItem value="Não Funcional">Não Funcional (RNF)</SelectItem>
            </SelectContent>
          </Select>
          {!isCliente && (
            <Button
              variant={showOnlyMine ? "default" : "outline"}
              size="sm"
              onClick={() => setShowOnlyMine(!showOnlyMine)}
              className={`h-9 rounded-xl text-sm ${showOnlyMine ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}`}
            >
              <UserCheck className="mr-1.5 h-4 w-4" />
              <span className="hidden sm:inline">Meus Projetos</span>
              <span className="sm:hidden">Meus</span>
            </Button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">
            {filteredRequirements.length} resultado{filteredRequirements.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* List */}
      {filteredRequirements.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="bg-slate-100 dark:bg-slate-800 rounded-3xl p-6 mb-4">
            <FileText className="h-9 w-9 text-slate-400" />
          </div>
          <p className="text-base font-semibold text-foreground">Nenhum requisito encontrado</p>
          <p className="text-sm text-muted-foreground mt-1">
            {searchTerm || statusFilter !== "all" || tipoFilter !== "all"
              ? "Tente ajustar os filtros"
              : 'Clique em "Novo Requisito" para começar'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredRequirements.map((req) => {
            const cfg = statusConfig[req.status_validacao];
            const isRF = req.tipo === "Funcional";

            return (
              <Link
                key={req.id_requisito}
                to={`/requirements/${req.id_requisito}`}
                className={`flex items-center gap-3 bg-card border border-border border-l-4 ${cfg?.border ?? "border-l-slate-300"} rounded-xl p-3.5 hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 transition-all duration-150 group`}
              >
                {/* Left: code + type */}
                <div className="flex flex-col items-start gap-1 flex-shrink-0 w-16 sm:w-20">
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 leading-none">
                    {req.codigo}
                  </span>
                  <Badge
                    variant="outline"
                    className={`text-[9px] sm:text-[10px] px-1.5 py-0 h-4 font-bold leading-none ${
                      isRF
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800"
                        : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {isRF ? "RF" : "RNF"}
                  </Badge>
                </div>

                {/* Center: description + project */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 sm:truncate">
                    {req.descricao}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{req.projeto_nome}</p>
                </div>

                {/* Right: status + chevron */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg?.dot ?? "bg-slate-400"}`} />
                    <span className={`hidden sm:inline text-xs font-semibold px-2 py-0.5 rounded-full border ${cfg?.badge ?? ""}`}>
                      {req.status_validacao}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-indigo-500 transition-colors" />
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <CreateRequirementModal
        open={isCreateModalOpen}
        onOpenChange={(open) => {
          setIsCreateModalOpen(open);
          if (!open) carregarRequisitos();
        }}
      />
    </div>
  );
}
