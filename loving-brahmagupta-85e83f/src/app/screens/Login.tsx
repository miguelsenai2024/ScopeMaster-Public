import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { FileText, AlertCircle, CheckCircle2 } from "lucide-react";
import bcrypt from "bcryptjs";
import { fetchUsuarioPorEmail, criarUsuarioPendente, atualizarUsuario } from "../lib/api";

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
        // Verifica se usuário já existe
        const usuarioExistente = await fetchUsuarioPorEmail(email);
        if (usuarioExistente) {
          setError("Este e-mail já está em uso.");
          setIsLoading(false);
          return;
        }

        // Criar usuário pendente (senha é criptografada dentro da função)
        await criarUsuarioPendente(nome, email, password);
        setSuccess("Cadastro realizado! Esperando autorização do Administrador.");
        setIsRegistering(false);
        setNome("");
        setPassword("");
      } else {
        // Buscar usuário pelo e-mail
        const usuario = await fetchUsuarioPorEmail(email);

        // Suporta senhas em texto puro (legado) e bcrypt
        const isBcrypt = usuario?.senha_hash?.startsWith('$2');
        const senhaCorreta = usuario && (
          isBcrypt
            ? await bcrypt.compare(password, usuario.senha_hash)
            : password === usuario.senha_hash
        );

        if (!senhaCorreta) {
          setError("Usuário ou senha incorretas.");
          setIsLoading(false);
          return;
        }

        // Migra senha legada para bcrypt silenciosamente
        if (!isBcrypt) {
          const novoHash = await bcrypt.hash(password, 10);
          await atualizarUsuario(usuario.id_usuario, { senha_hash: novoHash });
        }

        // Verifica se está pendente
        if (usuario.nome.startsWith("[PENDENTE] ")) {
          setError("Esperando autorização do Administrador.");
          setIsLoading(false);
          return;
        }

        // Autenticação bem-sucedida — salvar dados do usuário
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
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-card text-card-foreground rounded-lg shadow-xl border border-border p-8">
          {/* Logo e Título */}
          <div className="flex flex-col items-center mb-8">
            <div className="bg-[#2563eb] rounded-lg p-3 mb-4">
              <FileText className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-semibold">ScopeMaster</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Plataforma de Gerenciamento de Requisitos
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Mensagem de Erro */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-500">{error}</p>
              </div>
            )}
            
            {/* Mensagem de Sucesso */}
            {success && (
              <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3 flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-500">{success}</p>
              </div>
            )}

            {/* Campo de Nome (Apenas Registro) */}
            {isRegistering && (
              <div className="space-y-2">
                <Label htmlFor="nome">Nome Completo</Label>
                <Input
                  id="nome"
                  type="text"
                  placeholder="Seu Nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full"
                  disabled={isLoading}
                />
              </div>
            )}

            {/* Campo de E-mail */}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="seu.email@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full"
                disabled={isLoading}
              />
            </div>

            {/* Campo de Senha */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Senha</Label>
                {!isRegistering && (
                  <button
                    type="button"
                    className="text-sm text-[#2563eb] hover:underline"
                    onClick={() =>
                      alert(
                        "Funcionalidade de recuperação de senha não implementada neste protótipo"
                      )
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
                className="w-full"
                disabled={isLoading}
              />
            </div>

            {/* Botão Principal */}
            <Button
              type="submit"
              className="w-full bg-[#2563eb] hover:bg-[#1d4ed8] text-white"
              disabled={isLoading}
            >
              {isLoading 
                ? (isRegistering ? "Cadastrando..." : "Entrando...") 
                : (isRegistering ? "Cadastrar" : "Entrar")}
            </Button>
            
            <div className="text-center mt-4">
              <button
                type="button"
                className="text-sm text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setError("");
                  setSuccess("");
                }}
              >
                {isRegistering 
                  ? "Já tem uma conta? Faça login" 
                  : "Não tem uma conta? Cadastre-se"}
              </button>
            </div>
          </form>

          {/* Informações */}
          {!isRegistering && (
            <div className="mt-6 pt-6 border-t border-border">
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                <p className="text-xs text-blue-500">
                  <strong>Dica:</strong> Use o e-mail de um usuário cadastrado no banco de dados (ex: miguel_oliveira_dev@email.com) e qualquer senha com 6+ caracteres.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-muted-foreground">
          <p>© 2026 ScopeMaster. Todos os direitos reservados.</p>
        </div>
      </div>
    </div>
  );
}