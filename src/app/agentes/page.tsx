"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles, Plus, Search, Pencil, Trash2, Loader2,
  ChevronDown, X, Save, Bot, Code2, Zap, Globe, BarChart2,
  Palette, FileText, Target, Check
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

const SPECIALTIES = [
  { id: "redator", label: "Redator", icon: "✍️", color: "amber" },
  { id: "seo", label: "SEO", icon: "🔍", color: "green" },
  { id: "social", label: "Social Media", icon: "📱", color: "pink" },
  { id: "copy", label: "Copywriter", icon: "📣", color: "violet" },
  { id: "designer", label: "Designer", icon: "🎨", color: "blue" },
  { id: "analytics", label: "Analytics", icon: "📊", color: "indigo" },
  { id: "ilustrador", label: "Ilustrador", icon: "🖌️", color: "rose" },
  { id: "estrategista", label: "Estrategista", icon: "♟️", color: "slate" },
  { id: "geral", label: "Geral", icon: "🎯", color: "gray" },
];

const SPECIALTY_COLORS: Record<string, string> = {
  amber: "bg-amber-500/10 border-amber-500/20 text-amber-400",
  green: "bg-green-500/10 border-green-500/20 text-green-400",
  pink: "bg-pink-500/10 border-pink-500/20 text-pink-400",
  violet: "bg-violet-500/10 border-violet-500/20 text-violet-400",
  blue: "bg-blue-500/10 border-blue-500/20 text-blue-400",
  indigo: "bg-indigo-500/10 border-indigo-500/20 text-indigo-400",
  rose: "bg-rose-500/10 border-rose-500/20 text-rose-400",
  slate: "bg-slate-500/10 border-slate-500/20 text-slate-400",
  gray: "bg-gray-500/10 border-gray-500/20 text-foreground/70",
};

interface Agent {
  id: string;
  name: string;
  role: string;
  specialty: string;
  system_prompt: string;
  is_active: boolean;
  created_at: string;
  skills: string[];
}

interface AgentFormData {
  name: string;
  role: string;
  specialty: string;
  system_prompt: string;
  is_active: boolean;
  skills: string[];
}

const DEFAULT_FORM: AgentFormData = {
  name: "",
  role: "",
  specialty: "geral",
  system_prompt: "",
  is_active: true,
  skills: [],
};

const AVAILABLE_SKILLS = [
  { id: "gerar_imagem", label: "Gerar Imagem (DALL-E 3)", icon: "🎨", desc: "Permite que o agente crie imagens" },
  { id: "pesquisa_web", label: "Pesquisa Web", icon: "🌐", desc: "Buscar informações atualizadas na internet" },
  { id: "google_analytics", label: "Google Analytics", icon: "📈", desc: "Acesso a métricas e dados de tráfego" },
];

const PROMPT_TEMPLATES: Record<string, string> = {
  redator: `Você é um redator criativo especialista em criação de conteúdo editorial. Sua missão:

• Escrever textos fluentes, engajantes e com excelência gramatical
• Adaptar o tom de voz conforme o brandbook do cliente
• Criar headlines poderosas que geram cliques e leitura
• Estruturar conteúdos com introdução, desenvolvimento e CTA
• Respeitar a identidade e os valores da marca em cada palavra

Sempre entregue conteúdo pronto para publicação, sem rascunhos.`,

  seo: `Você é um especialista em SEO e AEO (Answer Engine Optimization). Sua missão:

• Otimizar conteúdos para ranqueamento orgânico e respostas de IA
• Usar palavras-chave naturalmente sem keyword stuffing
• Estruturar textos com H1, H2, H3 semânticos
• Incluir dados, estatísticas e citações para autoridade
• Criar meta descriptions e títulos otimizados
• Analisar intenção de busca antes de criar o conteúdo`,

  social: `Você é um especialista em redes sociais e conteúdo digital. Sua missão:

• Criar posts, legendas, stories e roteiros de reels
• Adaptar linguagem e formato para cada plataforma
• Gerar ideias de pautas e calendários de conteúdo
• Usar gatilhos de engajamento (perguntas, CTAs, enquetes)
• Escrever com a voz autêntica da marca
• Seguir as tendências de cada plataforma`,

  copy: `Você é um copywriter focado em conversão. Sua missão:

• Aplicar frameworks como AIDA, PAS, 4Ps e StoryBrand
• Escrever headlines irresistíveis e CTAs claros
• Criar pages de vendas, emails e anúncios que convertem
• Identificar e ativar as dores e desejos do público-alvo
• Usar prova social, escassez e autoridade estrategicamente
• Testar variações de copy para maximizar resultados`,

  designer: `Você é um especialista em comunicação visual e design. Sua missão:

• Criar briefs detalhados para peças visuais
• Descrever composições, hierarquias e grids
• Sugerir paletas de cores baseadas no brandbook
• Indicar tipografias, tamanhos e pesos corretos
• Descrever estilo fotográfico e referências de mood board
• Garantir consistência visual em todos os formatos`,

  analytics: `Você é um especialista em analytics e métricas de marketing. Sua missão:

• Analisar dados e extrair insights acionáveis
• Criar relatórios claros com visualizações sugeridas
• Identificar padrões e anomalias nas métricas
• Sugerir testes A/B e experimentos baseados em dados
• Traduzir números complexos em linguagem executiva
• Recomendar KPIs alinhados aos objetivos do negócio`,
};

function AgentCard({ agent, onEdit, onDelete, onToggle }: {
  agent: Agent;
  onEdit: (a: Agent) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
}) {
  const spec = SPECIALTIES.find((s) => s.id === agent.specialty);
  const colorClass = SPECIALTY_COLORS[spec?.color || "gray"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-foreground/3 border border-border-color rounded-2xl p-5 hover:border-border-color transition-all group relative ${!agent.is_active ? "opacity-50" : ""}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg border ${colorClass}`}>
            {spec?.icon || "🤖"}
          </div>
          <div>
            <h3 className="font-semibold text-foreground text-sm">{agent.name}</h3>
            <p className="text-xs text-muted mt-0.5">{agent.role}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onToggle(agent.id, !agent.is_active)}
            className={`p-1.5 rounded-lg transition-colors ${agent.is_active ? "text-emerald-500 hover:bg-emerald-500/10" : "text-muted/80 hover:bg-foreground/5"}`}
            title={agent.is_active ? "Desativar" : "Ativar"}>
            <Zap className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onEdit(agent)}
            className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onDelete(agent.id)}
            className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Specialty and Skills badges */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border ${colorClass}`}>
          {spec?.label || agent.specialty}
        </span>
        {agent.skills?.map(skillId => {
          const s = AVAILABLE_SKILLS.find(x => x.id === skillId);
          return s ? (
            <span key={skillId} className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border border-foreground/10 text-muted/80 bg-foreground/5" title={s.desc}>
              {s.icon} {s.label}
            </span>
          ) : null;
        })}
      </div>

      {/* System prompt preview */}
      <p className="text-xs text-muted leading-relaxed line-clamp-3">
        {agent.system_prompt}
      </p>

      {/* Status */}
      <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-border-color">
        <div className={`w-1.5 h-1.5 rounded-full ${agent.is_active ? "bg-emerald-500" : "bg-gray-600"}`} />
        <span className={`text-xs ${agent.is_active ? "text-emerald-500" : "text-muted/80"}`}>
          {agent.is_active ? "Ativo" : "Inativo"}
        </span>
        <span className="text-muted/60 text-xs ml-auto">
          {new Date(agent.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
        </span>
      </div>
    </motion.div>
  );
}

function AgentModal({ agent, orgId, onClose, onSaved }: {
  agent?: Agent;
  orgId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const [form, setForm] = useState<AgentFormData>(
    agent ? { 
        name: agent.name, 
        role: agent.role, 
        specialty: agent.specialty, 
        system_prompt: agent.system_prompt, 
        is_active: agent.is_active, 
        skills: agent.skills || [] 
      }
      : { ...DEFAULT_FORM }
  );
  const [loading, setLoading] = useState(false);

  const handleSpecialtyChange = (specialty: string) => {
    setForm((f) => ({
      ...f,
      specialty,
      system_prompt: f.system_prompt || PROMPT_TEMPLATES[specialty] || "",
    }));
  };

  const toggleSkill = (skillId: string) => {
    setForm(f => {
      if (f.skills.includes(skillId)) return { ...f, skills: f.skills.filter(id => id !== skillId) };
      return { ...f, skills: [...f.skills, skillId] };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.role || !form.system_prompt) return;
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();

    if (agent) {
      await supabase.from("agents").update({
        name: form.name, role: form.role, specialty: form.specialty,
        system_prompt: form.system_prompt, is_active: form.is_active,
        skills: form.skills,
        updated_at: new Date().toISOString(),
      }).eq("id", agent.id);
    } else {
      await supabase.from("agents").insert({
        org_id: orgId, name: form.name, role: form.role,
        specialty: form.specialty, system_prompt: form.system_prompt,
        is_active: form.is_active, skills: form.skills, created_by: user?.id,
      });
    }

    setLoading(false);
    onSaved();
    onClose();
  };

  const spec = SPECIALTIES.find((s) => s.id === form.specialty);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border-color rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[92vh]"
      >
        <div className="flex items-center justify-between p-5 border-b border-border-color">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-base border ${SPECIALTY_COLORS[SPECIALTIES.find(s => s.id === form.specialty)?.color || "gray"]}`}>
              {spec?.icon || "🤖"}
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {agent ? "Editar Agente" : "Novo Agente IA"}
            </h2>
          </div>
          <button onClick={onClose} className="p-1.5 text-muted hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Especialidade */}
          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-2">Especialidade</label>
            <div className="grid grid-cols-3 gap-2">
              {SPECIALTIES.map((s) => (
                <button type="button" key={s.id} onClick={() => handleSpecialtyChange(s.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs border transition-all ${
                    form.specialty === s.id
                      ? SPECIALTY_COLORS[s.color]
                      : "bg-foreground/3 border-border-color text-muted hover:border-border-color"
                  }`}>
                  {s.icon} {s.label}
                  {form.specialty === s.id && <Check className="w-3 h-3 ml-auto" />}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-foreground/70 block mb-1.5">Nome do Agente *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ex: Clara Redatora"
                className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" required />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground/70 block mb-1.5">Papel / Cargo *</label>
              <input value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
                placeholder="Ex: Redatora Sênior"
                className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" required />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-foreground/70">System Prompt *</label>
              <span className="text-xs text-muted/80">{form.system_prompt.length} caracteres</span>
            </div>
            <textarea value={form.system_prompt} onChange={(e) => setForm({ ...form, system_prompt: e.target.value })}
              rows={8}
              placeholder="Descreva detalhadamente como este agente deve se comportar, quais são seus objetivos, estilo de resposta e limitações..."
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-3 text-sm text-foreground font-mono placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all resize-none" required />
          </div>

          {/* Skills / Ferramentas */}
          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-2">Skills / Ferramentas</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {AVAILABLE_SKILLS.map((skill) => {
                const isSelected = form.skills.includes(skill.id);
                return (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => toggleSkill(skill.id)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                      isSelected ? "bg-blue-500/10 border-blue-500/30 text-blue-400" : "bg-foreground/5 border-border-color text-foreground hover:border-muted/30"
                    }`}
                  >
                    <div className="text-xl leading-none">{skill.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium">{skill.label}</div>
                      <div className={`text-[10px] mt-0.5 ${isSelected ? "text-blue-400/80" : "text-muted"}`}>{skill.desc}</div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 mt-0.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] text-muted mt-1.5">Estas ferramentas ficarão disponíveis para o LLM caso o agente precise usá-las durante o pipeline do Squad.</p>
          </div>

          {/* Rodapé e Toggle Ativo */} {PROMPT_TEMPLATES[form.specialty] && (
              <button type="button" onClick={() => setForm({ ...form, system_prompt: PROMPT_TEMPLATES[form.specialty] })}
                className="mt-1.5 text-xs text-blue-400 hover:text-blue-300 transition-colors">
                ↺ Usar template de {spec?.label}
              </button>
            )}

          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setForm({ ...form, is_active: !form.is_active })}
              className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? "bg-blue-600" : "bg-foreground/10"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.is_active ? "left-5" : "left-0.5"}`} />
            </button>
            <label className="text-sm text-foreground/70">Agente ativo</label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-sm transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={loading || !form.name || !form.role || !form.system_prompt}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {loading ? "Salvando..." : agent ? "Salvar Alterações" : "Criar Agente"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function AgentesPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [orgId, setOrgId] = useState("");
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterSpec, setFilterSpec] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | undefined>();

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;

    const [profileRes, agentsRes] = await Promise.all([
      supabase.from("profiles").select("full_name, role, org_id").eq("id", authUser.id).single(),
      supabase.from("agents").select("id, name, role, specialty, system_prompt, is_active, skills, created_at").order("created_at", { ascending: false })
    ]);

    if (profileRes.data) {
      setUser({ name: profileRes.data.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profileRes.data.role });
      setOrgId(profileRes.data.org_id || "");
    }
    if (agentsRes.data) setAgents(agentsRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este agente? Ele será removido de todos os squads.")) return;
    await supabase.from("agents").delete().eq("id", id);
    loadAll();
  };

  const handleToggle = async (id: string, active: boolean) => {
    await supabase.from("agents").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id", id);
    loadAll();
  };

  const handleEdit = (agent: Agent) => {
    setEditingAgent(agent);
    setShowModal(true);
  };

  const filtered = agents
    .filter((a) => filterSpec === "all" || a.specialty === filterSpec)
    .filter((a) => !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.role.toLowerCase().includes(search.toLowerCase()));

  const activeCount = agents.filter((a) => a.is_active).length;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Agentes IA"
          subtitle={`${activeCount} agentes ativos · ${agents.length} total`}
          action={{ label: "Novo Agente", onClick: () => { setEditingAgent(undefined); setShowModal(true); } }}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Filtros */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar agentes..."
                  className="w-full bg-foreground/5 border border-border-color rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground/80 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setFilterSpec("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${filterSpec === "all" ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                Todos ({agents.length})
              </button>
              {SPECIALTIES.map((s) => {
                const count = agents.filter((a) => a.specialty === s.id).length;
                if (count === 0) return null;
                return (
                  <button key={s.id} onClick={() => setFilterSpec(s.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${filterSpec === s.id ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                    {s.icon} {s.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-52 bg-foreground/3 rounded-2xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Bot className="w-12 h-12 text-muted/60 mb-4" />
              <p className="text-foreground/70 font-medium mb-2">{search ? "Nenhum agente encontrado" : "Nenhum agente criado"}</p>
              <p className="text-muted/80 text-sm mb-6 max-w-sm">
                {search ? "Tente outros termos" : "Crie agentes especializados para compor seus squads de execução"}
              </p>
              {!search && (
                <button onClick={() => { setEditingAgent(undefined); setShowModal(true); }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors">
                  <Plus className="w-4 h-4" /> Criar primeiro agente
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((agent) => (
                <AgentCard
                  key={agent.id}
                  agent={agent}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {showModal && (
        <AgentModal
          agent={editingAgent}
          orgId={orgId}
          onClose={() => { setShowModal(false); setEditingAgent(undefined); }}
          onSaved={loadAll}
        />
      )}
    </div>
  );
}
