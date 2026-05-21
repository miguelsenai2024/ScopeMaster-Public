import { useState, useEffect } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  Edit,
  Share2,
  MoreVertical,
  Calendar,
  User,
  Tag,
  Clock,
  CheckCircle2,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { Separator } from "../components/ui/separator";
import { fetchRequisitoPorId, atualizarStatusRequisito } from "../lib/api";
import type { RequisitoComProjeto } from "../lib/types";

const statusColors: Record<string, string> = {
  Aprovado: "bg-green-100 text-green-700 border-green-200",
  Pendente: "bg-amber-100 text-amber-700 border-amber-200",
  Rejeitado: "bg-red-100 text-red-700 border-red-200",
};

const tipoColors: Record<string, string> = {
  Funcional: "bg-blue-100 text-blue-700 border-blue-200",
  "Não Funcional": "bg-purple-100 text-purple-700 border-purple-200",
};

export function RequirementDetails() {
  const { id } = useParams();
  const [requirement, setRequirement] = useState<RequisitoComProjeto | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const carregar = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await fetchRequisitoPorId(id);
        setRequirement(data);
      } catch (err) {
        console.error("Erro ao carregar requisito:", err);
      } finally {
        setLoading(false);
      }
    };
    carregar();
  }, [id]);

  const handleAprovar = async () => {
    if (!requirement) return;
    try {
      setUpdating(true);
      const updated = await atualizarStatusRequisito(
        requirement.id_requisito,
        "Aprovado"
      );
      setRequirement((prev) =>
        prev ? { ...prev, status_validacao: updated.status_validacao } : null
      );
    } catch (err) {
      console.error("Erro ao aprovar requisito:", err);
    } finally {
      setUpdating(false);
    }
  };

  const handleRejeitar = async () => {
    if (!requirement) return;
    try {
      setUpdating(true);
      const updated = await atualizarStatusRequisito(
        requirement.id_requisito,
        "Rejeitado"
      );
      setRequirement((prev) =>
        prev ? { ...prev, status_validacao: updated.status_validacao } : null
      );
    } catch (err) {
      console.error("Erro ao rejeitar requisito:", err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3 text-muted-foreground">Carregando requisito...</span>
      </div>
    );
  }

  if (!requirement) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <h2 className="text-2xl font-semibold text-foreground">
            Requisito não encontrado
          </h2>
          <p className="text-muted-foreground mt-2">
            O requisito que você está procurando não existe.
          </p>
          <Button className="mt-4" asChild>
            <Link to="/requirements">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Voltar aos Requisitos
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const isAprovado = requirement.status_validacao === "Aprovado";

  return (
    <div className="p-6 space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link to="/requirements" className="hover:text-blue-600">
          Requisitos
        </Link>
        <span>/</span>
        <span className="text-foreground">{requirement.codigo}</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/requirements">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar
              </Link>
            </Button>
            <span className="text-sm font-medium text-blue-600">
              {requirement.codigo}
            </span>
            <Badge
              variant="outline"
              className={tipoColors[requirement.tipo] || ""}
            >
              {requirement.tipo}
            </Badge>
            <Badge
              variant="outline"
              className={statusColors[requirement.status_validacao] || ""}
            >
              {requirement.status_validacao}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold text-foreground mb-2">
            {requirement.descricao}
          </h1>
          {requirement.projeto && (
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Tag className="h-4 w-4" />
                Projeto: {requirement.projeto.nome}
              </span>
              {requirement.projeto.data_criacao && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    Criado em{" "}
                    {new Date(
                      requirement.projeto.data_criacao
                    ).toLocaleDateString("pt-BR")}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
        <div className="flex gap-2">
          {requirement.status_validacao === "Pendente" ? (
            <>
              <Button
                className="bg-green-600 hover:bg-green-700"
                onClick={handleAprovar}
                disabled={updating}
              >
                <Check className="h-4 w-4 mr-2" />
                Aprovar
              </Button>
              <Button
                variant="outline"
                className="border-red-300 text-red-700 hover:bg-red-50"
                onClick={handleRejeitar}
                disabled={updating}
              >
                Rejeitar
              </Button>
            </>
          ) : isAprovado ? (
            <Button className="bg-green-600 hover:bg-green-700" disabled>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Aprovado
            </Button>
          ) : (
            <Button
              variant="outline"
              className="border-red-300 text-red-700"
              disabled
            >
              Rejeitado
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="border-border shadow-sm">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Duplicar</DropdownMenuItem>
              <DropdownMenuItem>Exportar</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">
                Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Descrição do Requisito</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-foreground leading-relaxed">
                {requirement.descricao}
              </p>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Informações Técnicas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">
                    Código
                  </label>
                  <p className="text-sm font-medium text-foreground mt-1">
                    {requirement.codigo}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">
                    Tipo
                  </label>
                  <p className="text-sm font-medium text-foreground mt-1">
                    {requirement.tipo}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">
                    Status de Validação
                  </label>
                  <div className="mt-1">
                    <Badge
                      variant="outline"
                      className={
                        statusColors[requirement.status_validacao] || ""
                      }
                    >
                      {requirement.status_validacao}
                    </Badge>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground uppercase">
                    ID do Requisito
                  </label>
                  <p className="text-sm font-mono text-muted-foreground mt-1">
                    {requirement.id_requisito.slice(0, 8)}...
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Detalhes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  Projeto
                </label>
                <p className="text-sm font-medium text-foreground mt-1">
                  {requirement.projeto?.nome || "Desconhecido"}
                </p>
              </div>
              <Separator />
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  Descrição do Projeto
                </label>
                <p className="text-sm text-muted-foreground mt-1">
                  {requirement.projeto?.descricao || "Sem descrição"}
                </p>
              </div>
              <Separator />
              <div>
                <label className="text-xs font-medium text-muted-foreground uppercase">
                  Data de Criação do Projeto
                </label>
                <p className="text-sm font-medium text-foreground mt-1">
                  {requirement.projeto
                    ? new Date(
                        requirement.projeto.data_criacao
                      ).toLocaleDateString("pt-BR")
                    : "-"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg">Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant="outline"
                  className="bg-muted text-foreground border-border shadow-sm"
                >
                  <Tag className="mr-1 h-3 w-3" />
                  {requirement.tipo}
                </Badge>
                <Badge
                  variant="outline"
                  className="bg-muted text-foreground border-border shadow-sm"
                >
                  <Tag className="mr-1 h-3 w-3" />
                  {requirement.codigo}
                </Badge>
                {requirement.projeto && (
                  <Badge
                    variant="outline"
                    className="bg-muted text-foreground border-border shadow-sm"
                  >
                    <Tag className="mr-1 h-3 w-3" />
                    {requirement.projeto.nome}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
