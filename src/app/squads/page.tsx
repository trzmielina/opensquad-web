"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, Loader2, Terminal, Download, Cpu,
  Briefcase, Sparkles, BookOpen, X, ChevronDown, Copy, Check
} from "lucide-react";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";
import { useSearchParams, useRouter } from "next/navigation";

const MODES = [
  { id: "geral", label: "🎯 Geral", description: "Modo completo sem especialização" },
  { id: "redator", label: "✍️ Redator", description: "Criação de conteúdo editorial" },
  { id: "seo", label: "🔍 SEO", description: "Otimização para buscadores e IA" },
  { id: "social", label: "📱 Social Media", description: "Posts, stories e reels" },
  { id: "copy", label: "📣 Copywriter", description: "Copy persuasivo e CTAs" },
  { id: "designer", label: "🎨 Designer", description: "Briefs visuais e referências" },
  { id: "analytics", label: "📊 Analytics", description: "Análise de dados e métricas" },
];

const MODELS = [
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", color: "text-blue-400" },
  { id: "gpt-4o", label: "GPT-4o", color: "text-green-400" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini", color: "text-emerald-400" },
  { id: "claude-sonnet-4-5", label: "Claude Sonnet", color: "text-amber-400" },
];

interface Squad { id: string; name: string; mode: string; squad_agents: { execution_order: number; agents: { id: string; name: string; role: string; system_prompt: string } | null }[] }
interface Client { id: string; name: string; primary_color: string | null }
interface KnowledgeItem { type: string; title: string; content: string }

function MessageContent({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <div className="text-sm leading-relaxed whitespace-pre-wrap font-mono">{content}</div>
      <button
        onClick={handleCopy}
        className="absolute top-0 right-0 p-1.5 opacity-0 group-hover:opacity-100 bg-white/5 hover:bg-white/10 rounded-lg transition-all"
        title="Copiar"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gray-500" />}
      </button>
    </div>
  );
}

function SquadsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [squads, setSquads] = useState<Squad[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState("");
  const [selectedClientId, setSelectedClientId] = useState(searchParams.get("clientId") || "");
  const [selectedMode, setSelectedMode] = useState(searchParams.get("mode") || "geral");
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  const [clientKnowledge, setClientKnowledge] = useState<KnowledgeItem[]>([]);
  const [clientSocialImports, setClientSocialImports] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [showModePanel, setShowModePanel] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Carregar usuário, squads e clientes
  useEffect(() => {
    const loadAll = async () => {
      setIsLoadingData(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const [profileRes, squadsRes, clientsRes] = await Promise.all([
        supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single(),
        supabase.from("squads").select(`id, name, mode, squad_agents(execution_order, agents(id, name, role, system_prompt))`).order("created_at", { ascending: false }),
        supabase.from("clients").select("id, name, primary_color").eq("status", "active").order("name"),
      ]);

      if (profileRes.data) setUser({ name: profileRes.data.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profileRes.data.role });
      if (squadsRes.data) {
        setSquads(squadsRes.data as unknown as Squad[]);
        if (squadsRes.data.length > 0 && !selectedSquadId) setSelectedSquadId(squadsRes.data[0].id);
      }
      if (clientsRes.data) setClients(clientsRes.data);
      setIsLoadingData(false);
    };
    loadAll();
  }, []);

  // Carregar knowledge e redes sociais do cliente selecionado
  useEffect(() => {
    if (!selectedClientId) {
      setClientKnowledge([]);
      setClientSocialImports([]);
      return;
    }
    const loadClientData = async () => {
      const [knowledgeRes, socialRes] = await Promise.all([
        supabase
          .from("client_knowledge")
          .select("type, title, content")
          .eq("client_id", selectedClientId),
        supabase
          .from("social_imports")
          .select("platform, raw_data, processed_at")
          .eq("client_id", selectedClientId)
          .order("processed_at", { ascending: false })
      ]);
      
      setClientKnowledge(knowledgeRes.data || []);
      setClientSocialImports(socialRes.data || []);
    };
    loadClientData();
  }, [selectedClientId]);

  // Construir contexto completo do squad + cliente
  const activeSquad = squads.find((s) => s.id === selectedSquadId);
  const activeClient = clients.find((c) => c.id === selectedClientId);
  const activeMode = MODES.find((m) => m.id === selectedMode);

  const buildContext = () => {
    let ctx = "";

    if (activeMode && activeMode.id !== "geral") {
      ctx += `MODO DE OPERAÇÃO: ${activeMode.label} — ${activeMode.description}\n\n`;
    }

    if (activeSquad) {
      ctx += `SQUAD ATIVO: ${activeSquad.name}\n`;
      ctx += `Pipeline: ${activeSquad.squad_agents.length} agentes\n`;
      const sortedAgents = [...activeSquad.squad_agents].sort((a, b) => a.execution_order - b.execution_order);
      sortedAgents.forEach((sa, i) => {
        if (sa.agents) {
          ctx += `\nAGENTE ${i + 1}: ${sa.agents.name} (${sa.agents.role})\nInstruções: ${sa.agents.system_prompt}\n`;
        }
      });
      ctx += "\n";
    }

    if (activeClient && clientKnowledge.length > 0) {
      ctx += `\n===== BASE DE CONHECIMENTO: ${activeClient.name} =====\n`;
      const groupedByType = clientKnowledge.reduce((acc, item) => {
        if (!acc[item.type]) acc[item.type] = [];
        acc[item.type].push(item);
        return acc;
      }, {} as Record<string, KnowledgeItem[]>);

      const typeLabels: Record<string, string> = {
        brandbook: "BRANDBOOK", voice: "TOM DE VOZ", style: "ESTILO CRIATIVO",
        competitor: "CONCORRENTES", audience: "PÚBLICO-ALVO", other: "OUTRAS INFORMAÇÕES"
      };

      Object.entries(groupedByType).forEach(([type, items]) => {
        ctx += `\n[${typeLabels[type] || type.toUpperCase()}]\n`;
        items.forEach((item) => {
          ctx += `${item.title}:\n${item.content}\n\n`;
        });
      });
    }

    if (activeClient && clientSocialImports.length > 0) {
      ctx += `\n===== POSTS DE REFERÊNCIA (REDES SOCIAIS DE ${activeClient.name.toUpperCase()}) =====\n`;
      ctx += `Use os posts de redes sociais abaixo como guias definitivos de tom de voz, estilo de quebras de linha, emojis e estrutura de copy para os novos conteúdos:\n\n`;

      const allSocialPosts = clientSocialImports.flatMap((imp) => {
        const posts = imp.raw_data?.posts || [];
        return posts.map((post: any) => ({
          ...post,
          platform: imp.platform,
          processedAt: imp.processed_at
        }));
      }).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Pegamos as 6 postagens mais recentes
      const recentPosts = allSocialPosts.slice(0, 6);

      recentPosts.forEach((post: any, index: number) => {
        ctx += `Post #${index + 1} (${post.platform.toUpperCase()} - ${new Date(post.date).toLocaleDateString("pt-BR")}):\n`;
        if (post.title && post.title !== "Post Importado") {
          ctx += `Título/Tema: ${post.title}\n`;
        }
        ctx += `Legenda/Texto:\n"""\n${post.caption}\n"""\n`;
        ctx += `Engajamento de referência: ${post.likes} curtidas, ${post.comments} comentários\n`;
        ctx += `--------------------------------------------------\n\n`;
      });
    }

    return ctx;
  };

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/squad/run",
      body: {
        squadName: activeSquad?.name || "Motor Principal GH Squads",
        squadContext: buildContext(),
        model: selectedModel,
        clientName: activeClient?.name,
        mode: selectedMode,
      },
    }),
    onError: (e) => console.error("Erro no chat:", e),
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput("");
    sendMessage({ text });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDownload = () => {
    let md = `# Sessão GH Squads\n\n`;
    if (activeClient) md += `**Cliente:** ${activeClient.name}\n`;
    if (activeSquad) md += `**Squad:** ${activeSquad.name}\n`;
    md += `**Modo:** ${activeMode?.label}\n`;
    md += `**Data:** ${new Date().toLocaleString("pt-BR")}\n\n---\n\n`;
    messages.forEach((m) => {
      const role = m.role === "user" ? "👤 Usuário" : "🤖 Squad";
      const content = (m as any).content || "";
      md += `### ${role}\n${content}\n\n---\n\n`;
    });
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gh-squads-${new Date().toISOString().split("T")[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar title="Squad Terminal" subtitle="Execute com contexto de cliente e modo especializado" />

        <div className="flex-1 flex overflow-hidden">
          {/* Painel de configuração lateral */}
          <div className="w-64 border-r border-white/5 bg-[#0a0a0a] flex flex-col overflow-y-auto shrink-0">
            <div className="p-4 space-y-4">
              {/* Seletor de Cliente */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-gray-600 font-semibold block mb-2">
                  <Briefcase className="w-3 h-3 inline mr-1" /> Cliente
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 transition-all"
                >
                  <option value="">Sem cliente</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {selectedClientId && (clientKnowledge.length > 0 || clientSocialImports.length > 0) && (
                  <div className="mt-2 space-y-1">
                    {clientKnowledge.length > 0 && (
                      <p className="text-xs text-emerald-500 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                        {clientKnowledge.length} itens de contexto
                      </p>
                    )}
                    {clientSocialImports.length > 0 && (
                      <p className="text-xs text-blue-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block animate-pulse" />
                        {clientSocialImports.flatMap(imp => imp.raw_data?.posts || []).length} posts de referência
                      </p>
                    )}
                  </div>
                )}
                {selectedClientId && clientKnowledge.length === 0 && clientSocialImports.length === 0 && !isLoadingData && (
                  <p className="text-xs text-amber-500/70 mt-1.5">Nenhum contexto carregado</p>
                )}
              </div>

              {/* Seletor de Squad */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-gray-600 font-semibold block mb-2">
                  <Sparkles className="w-3 h-3 inline mr-1" /> Squad
                </label>
                {isLoadingData ? (
                  <div className="h-10 bg-white/5 rounded-xl animate-pulse" />
                ) : squads.length === 0 ? (
                  <p className="text-xs text-gray-600 px-1">Nenhum squad criado.</p>
                ) : (
                  <select
                    value={selectedSquadId}
                    onChange={(e) => setSelectedSquadId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-gray-300 focus:outline-none focus:border-blue-500/50 transition-all"
                  >
                    {squads.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.squad_agents.length} agentes)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Modo de Operação */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-gray-600 font-semibold block mb-2">
                  <BookOpen className="w-3 h-3 inline mr-1" /> Modo
                </label>
                <div className="space-y-1">
                  {MODES.map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setSelectedMode(mode.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                        selectedMode === mode.id
                          ? "bg-blue-500/10 border border-blue-500/20 text-blue-300"
                          : "text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modelo de IA */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-gray-600 font-semibold block mb-2">
                  <Cpu className="w-3 h-3 inline mr-1" /> Modelo
                </label>
                <div className="space-y-1">
                  {MODELS.map((model) => (
                    <button
                      key={model.id}
                      onClick={() => setSelectedModel(model.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                        selectedModel === model.id
                          ? "bg-white/10 border border-white/20 text-white"
                          : "text-gray-500 hover:text-gray-300 hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span className={model.color}>●</span> {model.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Terminal de chat */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Barra de status do contexto */}
            {(selectedClientId || selectedSquadId) && (
              <div className="flex items-center gap-3 px-5 py-2 bg-[#0a0a0a] border-b border-white/5 text-xs text-gray-500">
                {activeClient && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400">
                    <Briefcase className="w-3 h-3" /> {activeClient.name}
                  </span>
                )}
                {activeSquad && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-violet-500/10 border border-violet-500/20 rounded-full text-violet-400">
                    <Sparkles className="w-3 h-3" /> {activeSquad.name}
                  </span>
                )}
                {activeMode && activeMode.id !== "geral" && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-amber-400">
                    {activeMode.label}
                  </span>
                )}
                <span className="ml-auto text-gray-600">
                  {MODELS.find(m => m.id === selectedModel)?.label}
                </span>
                {messages.length > 0 && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-1 text-gray-600 hover:text-gray-300 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar
                  </button>
                )}
              </div>
            )}

            {/* Mensagens */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center mb-4">
                    <Bot className="w-8 h-8 text-gray-700" />
                  </div>
                  <h3 className="text-gray-400 font-medium mb-2">Terminal pronto</h3>
                  <p className="text-gray-600 text-sm max-w-sm">
                    {selectedClientId
                      ? `Contexto de "${activeClient?.name}" carregado. Digite sua instrução para o squad.`
                      : "Selecione um cliente para carregar o contexto e inicie uma sessão."}
                  </p>

                  {/* Quick starters */}
                  <div className="mt-8 grid grid-cols-1 gap-2 w-full max-w-md">
                    {[
                      "Crie um post para Instagram sobre nosso produto principal",
                      "Analise o tom de voz da marca e sugira melhorias",
                      "Escreva um email marketing para nossa base de leads",
                      "Crie um calendário de conteúdo para o próximo mês",
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="text-left px-4 py-2.5 bg-white/3 border border-white/5 rounded-xl text-sm text-gray-500 hover:text-gray-300 hover:border-white/10 transition-all"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={m.id}
                    className={`flex gap-4 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        m.role === "user"
                          ? "bg-blue-500/10 border border-blue-500/20 text-blue-400"
                          : "bg-violet-500/10 border border-violet-500/20 text-violet-400"
                      }`}
                    >
                      {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div
                      className={`max-w-[75%] rounded-2xl px-5 py-3.5 text-sm ${
                        m.role === "user"
                          ? "bg-blue-500/10 border border-blue-500/15 text-blue-100"
                          : "bg-white/3 border border-white/5 text-gray-200"
                      }`}
                    >
                      {m.role === "assistant" ? (
                        <MessageContent content={(m as any).content || ""} />
                      ) : (
                        <p className="leading-relaxed">{(m as any).content || ""}</p>
                      )}
                    </div>
                  </motion.div>
                ))
              )}

              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="bg-white/3 border border-white/5 rounded-2xl px-5 py-3.5 flex items-center gap-2">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
                        className="w-2 h-2 rounded-full bg-violet-400"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={onSubmit} className="p-4 border-t border-white/5 bg-[#0a0a0a]">
              <div className="relative flex items-center bg-white/5 border border-white/10 rounded-2xl focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      onSubmit(e as unknown as React.FormEvent);
                    }
                  }}
                  placeholder={
                    selectedClientId
                      ? `Instrua o squad com contexto de ${activeClient?.name}...`
                      : "Digite sua instrução para o squad..."
                  }
                  className="flex-1 bg-transparent px-5 py-4 text-sm text-gray-200 placeholder-gray-600 focus:outline-none"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="mr-2 p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-700 text-center mt-2">
                Enter para enviar · Shift+Enter para nova linha
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SquadsPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-[#050505]">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    }>
      <SquadsContent />
    </Suspense>
  );
}
