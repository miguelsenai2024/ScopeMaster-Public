import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Zap, AlertCircle, CheckCircle2, Shield, Users, BarChart3, FileCheck } from "lucide-react";
import bcrypt from "bcryptjs";
import { fetchUsuarioPorEmail, criarUsuarioPendente, atualizarUsuario } from "../lib/api";

const features = [
  { icon: FileCheck, text: "Rastreamento de requisitos em tempo real" },
  { icon: Users, text: "Colaboração entre equipes" },
  { icon: BarChart3, text: "Análises e métricas detalhadas" },
  { icon: Shield, text: "Controle de acesso por perfil" },
];

export function Login() {
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email || !password || (isRegistering && !nome)) {
      setError("Por favor, preencha todos os campos");
      return;
    }

    if (!email.includes("@")) {
      setError("Por favor, insira um e-mail válido");
      return;
    }

    if (password.length < 6) {
      setError("A senha deve ter pelo menos 6 caracteres");
      return;
    }

    setIsLoading(true);

    try {
      if (isRegistering) {
        const usuarioExistente = await fetchUsuarioPorEmail(email);
        if (usuarioExistente) {
          setError("Este e-mail já está em uso.");
          setIsLoading(false);
          return;
        }

        await criarUsuarioPendente(nome, email, password);
        setSuccess("Cadastro realizado! Esperando autorização do Administrador.");
        setIsRegistering(false);
        setNome("");
        setPassword("");
      } else {
        const usuario = await fetchUsuarioPorEmail(email);

        const isBcrypt = usuario?.senha_hash?.startsWith("$2");
        const senhaCorreta =
          usuario &&
          (isBcrypt
            ? await bcrypt.compare(password, usuario.senha_hash)
            : password === usuario.senha_hash);

        if (!senhaCorreta) {
          setError("Usuário ou senha incorretos.");
          setIsLoading(false);
          return;
        }

        if (!isBcrypt) {
          const novoHash = await bcrypt.hash(password, 10);
          await atualizarUsuario(usuario.id_usuario, { senha_hash: novoHash });
        }

        if (usuario.nome.startsWith("[PENDENTE] ")) {
          setError("Esperando autorização do Administrador.");
          setIsLoading(false);
          return;
        }

        localStorage.setItem("scopemaster_authenticated", "true");
        localStorage.setItem(
          "scopemaster_user",
          JSON.stringify({
            id: usuario.id_usuario,
            name: usuario.nome,
            email: usuario.email,
            role: usuario.perfil,
          })
        );
        navigate("/");
      }
    } catch (err) {
      console.error("Erro ao processar:", err);
      setError("Erro ao conectar ao servidor. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left side - Branding (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[55%] bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-800 flex-col justify-between p-12 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-white/5" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-white/5" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-white/3" />
        </div>

        {/* Logo */}
        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white tracking-tight">ScopeMaster</span>
          </div>
        </div>

        {/* Main content */}
        <div className="relative">
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Gerencie seus projetos com
            <span className="block text-blue-200">eficiência e clareza</span>
          </h2>
          <p className="text-indigo-200 text-lg mb-10 leading-relaxed">
            Plataforma completa para gerenciamento de requisitos de software com colaboração em tempo real.
          </p>

          <div className="space-y-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.text} className="flex items-center gap-4">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 flex-shrink-0">
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-indigo-100 text-sm">{feature.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="relative">
          <p className="text-indigo-300/70 text-sm">
            © 2026 ScopeMaster. Todos os direitos reservados.
          </p>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex flex-col items-center mb-8 lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 shadow-xl shadow-indigo-500/30 mb-4">
              <Zap className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">ScopeMaster</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Gerenciamento de Requisitos
            </p>
          </div>

          {/* Desktop heading */}
          <div className="hidden lg:block mb-8">
            <h1 className="text-3xl font-bold text-foreground">
              {isRegistering ? "Criar conta" : "Bem-vindo de volta"}
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              {isRegistering
                ? "Preencha os dados abaixo para criar sua conta"
                : "Entre com suas credenciais para acessar a plataforma"}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {success && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 flex items-start gap-3">
                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-600">{success}</p>
              </div>
            )}

            {isRegistering && (
              <div className="space-y-1.5">
                <Label htmlFor="nome" className="text-sm font-medium">
                  Nome Completo
                </Label>
                <Input
                  id="nome"
                  type="text"
                  placeholder="Seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-11 rounded-xl border-border bg-background"
                  disabled={isLoading}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">
                E-mail
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl border-border bg-background"
                disabled={isLoading}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-medium">
                  Senha
                </Label>
                {!isRegistering && (
                  <button
                    type="button"
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium hover:underline transition-colors"
                    onClick={() =>
                      alert("Funcionalidade de recuperação de senha não implementada neste protótipo")
                    }
                  >
                    Esqueceu a senha?
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 rounded-xl border-border bg-background"
                disabled={isLoading}
              />
            </div>

            <Button
              type="submit"
              className="w-full h-11 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/25 transition-all duration-200 mt-2"
              disabled={isLoading}
            >
              {isLoading
                ? isRegistering
                  ? "Cadastrando..."
                  : "Entrando..."
                : isRegistering
                ? "Criar conta"
                : "Entrar na plataforma"}
            </Button>

            <div className="text-center pt-1">
              <button
                type="button"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError("");
                  setSuccess("");
                }}
              >
                {isRegistering ? "Já tem uma conta? " : "Não tem uma conta? "}
                <span className="text-indigo-600 font-semibold hover:text-indigo-700">
                  {isRegistering ? "Faça login" : "Cadastre-se"}
                </span>
              </button>
            </div>
          </form>

          {!isRegistering && (
            <div className="mt-6">
              <div className="bg-indigo-500/8 border border-indigo-500/15 rounded-xl p-4">
                <p className="text-xs text-indigo-700 dark:text-indigo-400">
                  <strong>Dica:</strong> Use o e-mail de um usuário cadastrado no banco de dados e qualquer senha com 6+ caracteres.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
