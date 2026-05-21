import { Link, useLocation } from "react-router";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  FolderKanban,
  BarChart3,
  Settings,
  HelpCircle,
  UserCheck,
  CreditCard,
  X,
  Zap,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    const userStr = localStorage.getItem("scopemaster_user");
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        setUserRole(user.role);
        setUserName(user.name || "");
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    onClose();
  }, [location.pathname]);

  const navigation = [
    { name: "Painel de Propostas", href: "/", icon: LayoutDashboard },
    { name: "Fluxo de Ideias", href: "/requirements", icon: FileText },
    { name: "Projetos Aprovados", href: "/projects", icon: FolderKanban },
    { name: "Métricas de Aprovação", href: "/analytics", icon: BarChart3 },
  ];

  if (userRole === "Administrador") {
    navigation.push({ name: "Autorizar Usuários", href: "/autorizar-usuarios", icon: UserCheck });
  }

  if (userRole === "Cliente") {
    navigation.push({ name: "Planos e Pagamentos", href: "/pagamentos", icon: CreditCard });
  }

  const secondaryNavigation = [
    { name: "Configurações", href: "/settings", icon: Settings },
    { name: "Ajuda", href: "/help", icon: HelpCircle },
  ];

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-30 flex h-screen w-64 flex-col
        bg-sidebar border-r border-sidebar-border
        transition-transform duration-300 ease-in-out
        lg:relative lg:translate-x-0 lg:z-auto lg:flex-shrink-0
        ${isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"}
      `}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-sidebar-border/50">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-blue-600 shadow-lg shadow-indigo-500/30">
            <Zap className="h-4 w-4 text-white" />
          </div>
          <span className="text-base font-bold text-sidebar-foreground tracking-tight">
            ScopeMaster
          </span>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors"
          aria-label="Fechar menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        <p className="px-3 mb-2 text-[10px] font-semibold text-sidebar-foreground/30 uppercase tracking-widest">
          Navegação
        </p>
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.name}
              to={item.href}
              className={`
                flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150
                ${
                  active
                    ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25"
                    : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }
              `}
            >
              <Icon className={`h-4 w-4 flex-shrink-0 ${active ? "text-white" : ""}`} />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Secondary Navigation */}
      <div className="border-t border-sidebar-border/50 px-3 py-4 space-y-0.5">
        <p className="px-3 mb-2 text-[10px] font-semibold text-sidebar-foreground/30 uppercase tracking-widest">
          Sistema
        </p>
        {secondaryNavigation.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.name}
              to={item.href}
              className={`
                flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150
                ${
                  active
                    ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg shadow-indigo-500/25"
                    : "text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                }
              `}
            >
              <Icon className={`h-4 w-4 flex-shrink-0 ${active ? "text-white" : ""}`} />
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* User Info at Bottom */}
      {userName && (
        <div className="border-t border-sidebar-border/50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white text-xs font-bold flex-shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">{userName}</p>
              <p className="text-xs text-sidebar-foreground/40 truncate">{userRole}</p>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
