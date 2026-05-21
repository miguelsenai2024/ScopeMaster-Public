import { useState, useEffect, useCallback } from "react";
import { Bell, Search, User, LogOut, Check, BellOff, Menu, X } from "lucide-react";
import { useNavigate } from "react-router";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { ThemeToggle } from "./ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Avatar, AvatarFallback } from "./ui/avatar";
import {
  fetchNotificacoes,
  contarNotificacoesNaoLidas,
  marcarNotificacaoComoLida,
  marcarTodasComoLidas,
} from "../lib/api";
import type { Notificacao } from "../lib/types";

type NotificacaoComProjeto = Notificacao & { projeto_nome?: string };

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const [notificacoes, setNotificacoes] = useState<NotificacaoComProjeto[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);

  const userDataString = localStorage.getItem("scopemaster_user");
  const userData = userDataString ? JSON.parse(userDataString) : null;
  const userId = userData?.id || "";
  const userName = userData?.name || "Usuário";
  const userRole = userData?.role || "Membro";
  const userInitials = userName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const carregarNotificacoes = useCallback(async () => {
    if (!userId) return;
    try {
      const [data, count] = await Promise.all([
        fetchNotificacoes(userId),
        contarNotificacoesNaoLidas(userId),
      ]);
      setNotificacoes(data);
      setNaoLidas(count);
    } catch (err) {
      console.error("Erro ao carregar notificações:", err);
    }
  }, [userId]);

  useEffect(() => {
    carregarNotificacoes();
    const interval = setInterval(carregarNotificacoes, 30000);
    return () => clearInterval(interval);
  }, [carregarNotificacoes]);

  const handleClickNotificacao = async (notif: NotificacaoComProjeto) => {
    if (!notif.lida) {
      await marcarNotificacaoComoLida(notif.id_notificacao);
      setNaoLidas((prev) => Math.max(0, prev - 1));
      setNotificacoes((prev) =>
        prev.map((n) =>
          n.id_notificacao === notif.id_notificacao ? { ...n, lida: true } : n
        )
      );
    }
    if (notif.id_projeto) {
      navigate(`/projects/${notif.id_projeto}`);
    }
  };

  const handleMarcarTodasLidas = async () => {
    if (!userId) return;
    await marcarTodasComoLidas(userId);
    setNaoLidas(0);
    setNotificacoes((prev) => prev.map((n) => ({ ...n, lida: true })));
  };

  const handleLogout = () => {
    localStorage.removeItem("scopemaster_authenticated");
    localStorage.removeItem("scopemaster_user");
    navigate("/login");
  };

  const formatarData = (dataStr: string) => {
    const agora = new Date();
    const data = new Date(dataStr);
    const diffMs = agora.getTime() - data.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHoras = Math.floor(diffMin / 60);
    const diffDias = Math.floor(diffHoras / 24);

    if (diffMin < 1) return "Agora";
    if (diffMin < 60) return `${diffMin}min atrás`;
    if (diffHoras < 24) return `${diffHoras}h atrás`;
    if (diffDias < 7) return `${diffDias}d atrás`;
    return data.toLocaleDateString("pt-BR");
  };

  const getTipoCor = (tipo: string) => {
    switch (tipo) {
      case "membro_adicionado": return "bg-blue-500";
      case "membro_removido": return "bg-orange-500";
      case "projeto_editado": return "bg-amber-500";
      case "projeto_excluido": return "bg-red-500";
      case "requisito_criado": return "bg-green-500";
      case "requisito_aprovado": return "bg-emerald-500";
      case "requisito_rejeitado": return "bg-red-400";
      default: return "bg-indigo-500";
    }
  };

  return (
    <header className="flex h-16 items-center gap-3 border-b border-border bg-card/50 backdrop-blur-sm px-4 lg:px-6 flex-shrink-0">
      {/* Hamburger - mobile only */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden text-foreground hover:bg-accent flex-shrink-0"
        onClick={onMenuClick}
        aria-label="Abrir menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Search - desktop */}
      <div className="flex-1 max-w-xl hidden sm:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Buscar requisitos, projetos..."
            className="pl-10 bg-background border-border text-foreground h-9 rounded-lg"
          />
        </div>
      </div>

      {/* Search - mobile toggle */}
      <div className="flex-1 sm:hidden">
        {searchOpen ? (
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar..."
                className="pl-10 bg-background border-border h-9 rounded-lg w-full"
                autoFocus
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="flex-shrink-0 h-9 w-9"
              onClick={() => setSearchOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>

      {/* Right section */}
      <div className="flex items-center gap-1 ml-auto">
        {/* Search button - mobile only */}
        {!searchOpen && (
          <Button
            variant="ghost"
            size="icon"
            className="sm:hidden text-foreground h-9 w-9"
            onClick={() => setSearchOpen(true)}
          >
            <Search className="h-4 w-4" />
          </Button>
        )}

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative text-foreground h-9 w-9">
              <Bell className="h-4 w-4" />
              {naoLidas > 0 && (
                <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                  {naoLidas > 9 ? "9+" : naoLidas}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 sm:w-96">
            <div className="flex items-center justify-between px-3 py-2">
              <DropdownMenuLabel className="p-0 text-base">Notificações</DropdownMenuLabel>
              {naoLidas > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-indigo-600 hover:text-indigo-700"
                  onClick={(e) => {
                    e.preventDefault();
                    handleMarcarTodasLidas();
                  }}
                >
                  <Check className="mr-1 h-3 w-3" />
                  Marcar todas como lidas
                </Button>
              )}
            </div>
            <DropdownMenuSeparator />

            {notificacoes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 px-4">
                <BellOff className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">Sem notificações</p>
                <p className="text-xs text-muted-foreground mt-1 text-center">
                  Você será notificado quando alguém modificar um projeto que você participa.
                </p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto">
                {notificacoes.map((notif) => (
                  <DropdownMenuItem
                    key={notif.id_notificacao}
                    className={`flex items-start gap-3 px-3 py-3 cursor-pointer ${
                      !notif.lida ? "bg-indigo-50/70 hover:bg-indigo-50" : "hover:bg-muted/50"
                    }`}
                    onClick={() => handleClickNotificacao(notif)}
                  >
                    <div className="flex-shrink-0 mt-1">
                      <div className={`h-2.5 w-2.5 rounded-full ${getTipoCor(notif.tipo)}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm leading-snug ${
                          !notif.lida ? "font-medium text-foreground" : "text-muted-foreground"
                        }`}
                      >
                        {notif.mensagem}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {notif.projeto_nome && (
                          <span className="text-xs text-indigo-600 font-medium">
                            {notif.projeto_nome}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {formatarData(notif.data_criacao)}
                        </span>
                      </div>
                    </div>
                    {!notif.lida && (
                      <div className="flex-shrink-0 mt-1">
                        <div className="h-2 w-2 rounded-full bg-indigo-600" />
                      </div>
                    )}
                  </DropdownMenuItem>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 px-2 h-9">
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xs font-bold">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="text-left hidden md:block">
                <div className="text-sm font-medium text-foreground leading-none">{userName}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{userRole}</div>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Minha Conta</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              Perfil
            </DropdownMenuItem>
            <DropdownMenuItem>Configurações</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
