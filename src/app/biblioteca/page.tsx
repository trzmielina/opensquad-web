"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, Plus, Search, Tag, Copy, Check,
  Trash2, Star, Filter, Sparkles, Briefcase
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

interface Prompt {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  usage_count: number;
  is_public: boolean;
  client_id: string | null;
  created_at: string;
}

const CATEGORIES = [
  { id: "all", label: "Todos", emoji: "📚" },
  { id: "redacao", label: "Redação", emoji: "✍️" },
  { id: "seo", label: "SEO", emoji: "🔍" },
  { id: "social", label: "Social Media", emoji: "📱" },
  { id: "design", label: "Design", emoji: "🎨" },
  { id: "copy", label: "Copy", emoji: "📣" },
  { id: "analytics", label: "Analytics", emoji: "📊" },
  { id: "estrategia", label: "Estratégia", emoji: "♟️" },
  { id: "geral", label: "Geral", emoji: "🎯" },
];

function PromptCard({ prompt, onCopy, onDelete, onUse }: {
  prompt: Prompt;
  onCopy: (content: string) => void;
  onDelete: (id: string) => void;
  onUse: (content: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const cat = CATEGORIES.find((c) => c.id === prompt.category);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(prompt.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    onCopy(prompt.content);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-foreground/3 border border-border-color rounded-2xl p-5 hover:border-border-color transition-all group flex flex-col"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-base">{cat?.emoji || "📝"}</span>
          <h3 className="font-medium text-white text-sm truncate">{prompt.title}</h3>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {prompt.usage_count > 0 && (
            <span className="text-xs text-muted/80 flex items-center gap-1">
              <Star className="w-3 h-3" /> {prompt.usage_count}
            </span>
          )}
        </div>
      </div>

      <p className="text-sm text-muted leading-relaxed line-clamp-3 flex-1 mb-4">
        {prompt.content}
      </p>

      {prompt.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {prompt.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="text-xs px-2 py-0.5 bg-foreground/5 border border-border-color rounded-full text-muted">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2 pt-3 border-t border-border-color">
        <button
          onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-foreground/70 hover:text-white bg-foreground/5 hover:bg-foreground/10 rounded-lg transition-all"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copiado!" : "Copiar"}
        </button>
        <button
          onClick={() => onUse(prompt.content)}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-blue-400 hover:text-white bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 rounded-lg transition-all"
        >
          <Sparkles className="w-3.5 h-3.5" /> Usar no Terminal
        </button>
        <button
          onClick={() => onDelete(prompt.id)}
          className="p-2 text-muted/80 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

function NewPromptModal({ onClose, onSaved, clients }: {
  onClose: () => void;
  onSaved: () => void;
  clients: { id: string; name: string }[];
}) {
  const supabase = createClient();
  const [form, setForm] = useState({
    title: "", content: "", category: "geral", tags: "", client_id: "", is_public: false
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = await supabase.from("profiles").select("org_id").eq("id", user!.id).single();

    const tags = form.tags.split(",").map((t) => t.trim()).filter(Boolean);

    await supabase.from("prompt_library").insert({
      org_id: profile?.org_id,
      client_id: form.client_id || null,
      title: form.title.trim(),
      content: form.content.trim(),
      category: form.category,
      tags,
      is_public: form.is_public,
      created_by: user?.id,
    });

    setLoading(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border-color rounded-2xl w-full max-w-xl shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-5 border-b border-border-color">
          <h2 className="text-base font-semibold text-foreground">Novo Prompt</h2>
          <button onClick={onClose} className="p-1.5 text-muted hover:text-white transition-colors">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-1.5">Título *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex: Post Instagram — Produto Hero"
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" required />
          </div>

          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-1.5">Prompt *</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={6}
              placeholder="Escreva o prompt completo aqui. Você pode usar variáveis como {NOME_DO_CLIENTE} ou {PRODUTO}..."
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-3 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all resize-none" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground/70 block mb-1.5">Categoria</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-foreground/5 border border-border-color rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-blue-500/50 transition-all">
                {CATEGORIES.filter(c => c.id !== "all").map((c) => (
                  <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground/70 block mb-1.5">Cliente (opcional)</label>
              <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className="w-full bg-foreground/5 border border-border-color rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-blue-500/50 transition-all">
                <option value="">Geral (todos)</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-1.5">Tags (separadas por vírgula)</label>
            <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="instagram, produto, engajamento"
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
          </div>

          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setForm({ ...form, is_public: !form.is_public })}
              className={`relative w-10 h-5 rounded-full transition-colors ${form.is_public ? "bg-blue-600" : "bg-foreground/10"}`}>
              <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.is_public ? "left-5" : "left-0.5"}`} />
            </button>
            <label className="text-sm text-foreground/70">Visível para toda a organização</label>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-sm transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={loading || !form.title || !form.content}
              className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50">
              {loading ? "Salvando..." : "Salvar Prompt"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function BibliotecaPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [showModal, setShowModal] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;

    const [profileRes, promptsRes, clientsRes] = await Promise.all([
      supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single(),
      supabase.from("prompt_library").select("*").order("usage_count", { ascending: false }),
      supabase.from("clients").select("id, name").eq("status", "active").order("name"),
    ]);

    if (profileRes.data) setUser({ name: profileRes.data.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profileRes.data.role });
    if (promptsRes.data) setPrompts(promptsRes.data);
    if (clientsRes.data) setClients(clientsRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este prompt?")) return;
    await supabase.from("prompt_library").delete().eq("id", id);
    loadAll();
  };

  const handleUse = async (content: string) => {
    router.push(`/squads?prompt=${encodeURIComponent(content)}`);
  };

  const handleCopy = async (id: string) => {
    await supabase.from("prompt_library").update({ usage_count: (prompts.find(p => p.id === id)?.usage_count || 0) + 1 }).eq("id", id);
  };

  const filtered = prompts
    .filter((p) => activeCategory === "all" || p.category === activeCategory)
    .filter((p) => !search || p.title.toLowerCase().includes(search.toLowerCase()) || p.content.toLowerCase().includes(search.toLowerCase()) || p.tags.some(t => t.includes(search.toLowerCase())));

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Biblioteca de Prompts"
          subtitle={`${prompts.length} prompts salvos`}
          action={{ label: "Novo Prompt", onClick: () => setShowModal(true) }}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Busca e categorias */}
          <div className="space-y-4 mb-8">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar prompts..."
                className="w-full bg-foreground/5 border border-border-color rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground/80 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {CATEGORIES.map((cat) => (
                <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    activeCategory === cat.id
                      ? "bg-blue-600 text-white"
                      : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"
                  }`}>
                  {cat.emoji} {cat.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-52 bg-foreground/3 rounded-2xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <BookOpen className="w-12 h-12 text-muted/60 mb-4" />
              <p className="text-foreground/70 font-medium mb-2">
                {search ? "Nenhum prompt encontrado" : "Biblioteca vazia"}
              </p>
              <p className="text-muted/80 text-sm mb-6">
                {search ? "Tente outros termos" : "Salve prompts reutilizáveis para sua equipe"}
              </p>
              {!search && (
                <button onClick={() => setShowModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors">
                  <Plus className="w-4 h-4" /> Criar primeiro prompt
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onCopy={() => handleCopy(prompt.id)}
                  onDelete={handleDelete}
                  onUse={handleUse}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {showModal && (
        <NewPromptModal
          onClose={() => setShowModal(false)}
          onSaved={loadAll}
          clients={clients}
        />
      )}
    </div>
  );
}
