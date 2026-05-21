"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Globe, Building2, Pencil, Trash2, Plus,
  BookOpen, Mic, Palette, Target, Clock, Save, X,
  ChevronDown, Loader2, Sparkles, ExternalLink
} from "lucide-react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

interface Client {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  logo_url: string | null;
  primary_color: string | null;
  status: string;
  created_at: string;
}

interface KnowledgeItem {
  id: string;
  type: string;
  title: string;
  content: string;
  created_at: string;
}

const TABS = [
  { id: "brandbook", label: "Brandbook", icon: BookOpen, description: "Diretrizes da marca" },
  { id: "voice", label: "Tom de Voz", icon: Mic, description: "Personalidade e linguagem" },
  { id: "style", label: "Estilo Criativo", icon: Palette, description: "Visual e referências" },
  { id: "competitor", label: "Concorrentes", icon: Target, description: "Análise competitiva" },
  { id: "other", label: "Outros", icon: Clock, description: "Informações adicionais" },
];

function KnowledgeCard({
  item,
  onEdit,
  onDelete,
}: {
  item: KnowledgeItem;
  onEdit: (item: KnowledgeItem) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const preview = item.content.slice(0, 200);
  const hasMore = item.content.length > 200;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/3 border border-white/5 rounded-xl p-4 group"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h4 className="font-medium text-white text-sm">{item.title}</h4>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={() => onEdit(item)}
            className="p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">
        {expanded ? item.content : preview}
        {hasMore && !expanded && "..."}
      </div>

      {hasMore && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          {expanded ? "Ver menos" : "Ver mais"}
          <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
        </button>
      )}

      <p className="text-xs text-gray-600 mt-3 pt-3 border-t border-white/5">
        {new Date(item.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
      </p>
    </motion.div>
  );
}

function KnowledgeEditor({
  type,
  clientId,
  item,
  onClose,
  onSaved,
}: {
  type: string;
  clientId: string;
  item?: KnowledgeItem;
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const [title, setTitle] = useState(item?.title || "");
  const [content, setContent] = useState(item?.content || "");
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const tabLabel = TABS.find((t) => t.id === type)?.label || type;

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) return;
    setLoading(true);

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    if (item) {
      await supabase
        .from("client_knowledge")
        .update({ title: title.trim(), content: content.trim(), updated_at: new Date().toISOString() })
        .eq("id", item.id);
    } else {
      await supabase.from("client_knowledge").insert({
        client_id: clientId,
        type,
        title: title.trim(),
        content: content.trim(),
        created_by: user.id,
      });
    }

    setLoading(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-[#0f0f0f] border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-5 border-b border-white/5">
          <h2 className="text-base font-semibold text-white">
            {item ? "Editar" : "Adicionar"} — {tabLabel}
          </h2>
          <button onClick={onClose} className="p-1.5 text-gray-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-400 block mb-1.5">Título *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Ex: ${type === "brandbook" ? "Missão e Valores" : type === "voice" ? "Tom Informal e Descontraído" : "Referências Visuais"}`}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-gray-400">Conteúdo *</label>
              <span className="text-xs text-gray-600">{content.length} caracteres</span>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={10}
              placeholder={
                type === "brandbook"
                  ? "Descreva a missão, visão, valores e diretrizes da marca..."
                  : type === "voice"
                  ? "Como a marca se comunica? Formal ou informal? Que palavras usa ou evita? Exemplos de mensagens aprovadas..."
                  : type === "style"
                  ? "Paleta de cores (HEX), tipografia preferida, mood board, referências visuais, estilo fotográfico..."
                  : type === "competitor"
                  ? "Nome do concorrente, pontos fortes, pontos fracos, diferenciais da nossa marca vs a deles..."
                  : "Informações relevantes sobre o cliente..."
              }
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all resize-none leading-relaxed"
            />
          </div>
        </div>

        <div className="flex gap-3 p-5 border-t border-white/5">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={loading || !title.trim() || !content.trim()}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {loading ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function KnowledgeTab({ clientId, type }: { clientId: string; type: string }) {
  const supabase = createClient();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | undefined>();

  const tab = TABS.find((t) => t.id === type);

  const loadItems = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("client_knowledge")
      .select("*")
      .eq("client_id", clientId)
      .eq("type", type)
      .order("created_at", { ascending: false });
    setItems(data || []);
    setLoading(false);
  }, [supabase, clientId, type]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este item?")) return;
    await supabase.from("client_knowledge").delete().eq("id", id);
    loadItems();
  };

  const handleEdit = (item: KnowledgeItem) => {
    setEditingItem(item);
    setShowEditor(true);
  };

  return (
    <div>
      {/* Cabeçalho da aba */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-sm text-gray-400">{tab?.description}</p>
          <p className="text-xs text-gray-600 mt-0.5">{items.length} {items.length === 1 ? "item" : "itens"} cadastrados</p>
        </div>
        <button
          onClick={() => { setEditingItem(undefined); setShowEditor(true); }}
          className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-sm rounded-xl transition-all"
        >
          <Plus className="w-4 h-4" /> Adicionar
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-32 bg-white/3 rounded-xl animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-white/10 rounded-2xl">
          {tab && <tab.icon className="w-8 h-8 text-gray-700 mb-3" />}
          <p className="text-gray-500 text-sm mb-2">Nenhum conteúdo de {tab?.label} cadastrado</p>
          <p className="text-gray-700 text-xs mb-5 max-w-xs">
            Adicione informações de {tab?.description?.toLowerCase()} para que os squads utilizem como contexto
          </p>
          <button
            onClick={() => { setEditingItem(undefined); setShowEditor(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-xl transition-colors"
          >
            <Plus className="w-4 h-4" /> Adicionar {tab?.label}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {items.map((item) => (
            <KnowledgeCard
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showEditor && (
        <KnowledgeEditor
          type={type}
          clientId={clientId}
          item={editingItem}
          onClose={() => { setShowEditor(false); setEditingItem(undefined); }}
          onSaved={loadItems}
        />
      )}
    </div>
  );
}

export default function ClientDetailPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const supabase = createClient();

  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [client, setClient] = useState<Client | null>(null);
  const [activeTab, setActiveTab] = useState("brandbook");
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;
    const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single();
    if (profile) setUser({ name: profile.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profile.role });
  }, [supabase]);

  const loadClient = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("clients").select("*").eq("id", clientId).single();
    if (data) setClient(data);
    setLoading(false);
  }, [supabase, clientId]);

  useEffect(() => {
    loadUser();
    loadClient();
  }, [loadUser, loadClient]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const bgColor = client?.primary_color || "#3b82f6";
  const initials = client?.name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title={client?.name || "Carregando..."}
          subtitle={client?.industry || "Perfil do Cliente"}
          action={{ label: "Usar no Terminal", onClick: () => router.push(`/squads?clientId=${clientId}`) }}
        />

        <main className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
            </div>
          ) : !client ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <p>Cliente não encontrado</p>
              <button onClick={() => router.push("/clientes")} className="mt-3 text-blue-400 text-sm">← Voltar</button>
            </div>
          ) : (
            <>
              {/* Header do cliente */}
              <div className="px-8 pt-6 pb-0 border-b border-white/5">
                <button
                  onClick={() => router.push("/clientes")}
                  className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-300 mb-5 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" /> Todos os clientes
                </button>

                <div className="flex items-start gap-5 mb-6">
                  {/* Logo */}
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold shrink-0 shadow-xl"
                    style={{ backgroundColor: bgColor + "22", border: `2px solid ${bgColor}44`, color: bgColor }}
                  >
                    {initials}
                  </div>

                  <div className="flex-1">
                    <h1 className="text-2xl font-bold text-white mb-1">{client.name}</h1>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      {client.industry && (
                        <span className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5" /> {client.industry}
                        </span>
                      )}
                      {client.website && (
                        <a
                          href={client.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 hover:text-blue-400 transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          {client.website.replace(/^https?:\/\//, "")}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Usar no squad */}
                  <button
                    onClick={() => router.push(`/squads?clientId=${clientId}`)}
                    className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-medium rounded-xl hover:brightness-110 transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    Acionar Squad
                  </button>
                </div>

                {/* Abas */}
                <div className="flex gap-1">
                  {TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all ${
                        activeTab === tab.id
                          ? "text-blue-400 border-blue-500"
                          : "text-gray-500 border-transparent hover:text-gray-300 hover:border-white/10"
                      }`}
                    >
                      <tab.icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conteúdo da aba */}
              <div className="p-8">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    <KnowledgeTab clientId={clientId} type={activeTab} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
