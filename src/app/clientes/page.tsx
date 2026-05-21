"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Briefcase, Plus, Search, Globe, Building2,
  CheckCircle, PauseCircle, Archive, ChevronRight,
  TrendingUp, Users
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

interface Client {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  logo_url: string | null;
  primary_color: string | null;
  status: "active" | "paused" | "archived";
  created_at: string;
}

const STATUS_CONFIG = {
  active: { label: "Ativo", icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
  paused: { label: "Pausado", icon: PauseCircle, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
  archived: { label: "Arquivado", icon: Archive, color: "text-gray-500", bg: "bg-gray-500/10 border-gray-500/20" },
};

const INDUSTRIES = [
  "Tecnologia", "Varejo", "Saúde", "Educação", "Financeiro",
  "Imobiliário", "Alimentação", "Moda", "Indústria", "Serviços", "Outros"
];

function ClientCard({ client, onClick }: { client: Client; onClick: () => void }) {
  const status = STATUS_CONFIG[client.status];
  const initials = client.name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const bgColor = client.primary_color || "#3b82f6";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className="bg-white/3 border border-white/5 rounded-2xl p-5 cursor-pointer hover:border-white/10 hover:bg-white/5 transition-all duration-200 group"
    >
      <div className="flex items-start gap-4 mb-4">
        {/* Logo / Avatar */}
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg"
          style={{ backgroundColor: bgColor + "33", border: `1px solid ${bgColor}44` }}
        >
          <span style={{ color: bgColor }}>{initials}</span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-white truncate group-hover:text-blue-300 transition-colors">
              {client.name}
            </h3>
          </div>
          {client.industry && (
            <p className="text-xs text-gray-500 flex items-center gap-1">
              <Building2 className="w-3 h-3" />
              {client.industry}
            </p>
          )}
        </div>

        {/* Status badge */}
        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-medium ${status.bg} ${status.color} shrink-0`}>
          <status.icon className="w-3 h-3" />
          {status.label}
        </div>
      </div>

      {client.website && (
        <p className="text-xs text-gray-600 flex items-center gap-1.5 mb-4 truncate">
          <Globe className="w-3 h-3 shrink-0" />
          {client.website.replace(/^https?:\/\//, "")}
        </p>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-white/5">
        <span className="text-xs text-gray-600">
          {new Date(client.created_at).toLocaleDateString("pt-BR")}
        </span>
        <span className="text-xs text-blue-400 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          Ver detalhes <ChevronRight className="w-3 h-3" />
        </span>
      </div>
    </motion.div>
  );
}

function NewClientModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const supabase = createClient();
  const [form, setForm] = useState({
    name: "", website: "", industry: "", primary_color: "#3b82f6", status: "active" as const
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data: profile } = await supabase
      .from("profiles")
      .select("org_id")
      .eq("id", user.id)
      .single();

    if (!profile?.org_id) {
      setError("Sua conta não está vinculada a uma organização. Contate o admin.");
      setLoading(false);
      return;
    }

    const { error: insertError } = await supabase.from("clients").insert({
      org_id: profile.org_id,
      name: form.name.trim(),
      website: form.website.trim() || null,
      industry: form.industry || null,
      primary_color: form.primary_color,
      status: form.status,
      created_by: user.id,
    });

    if (insertError) {
      setError("Erro ao criar cliente: " + insertError.message);
      setLoading(false);
    } else {
      onCreated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-6 w-full max-w-md shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-white mb-5">Novo Cliente</h2>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-400 block mb-1.5">Nome *</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: Empresa ABC"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition-all"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 block mb-1.5">Website</label>
            <input
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="https://empresa.com.br"
              type="url"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 transition-all"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 block mb-1.5">Segmento</label>
            <select
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500/50 transition-all"
            >
              <option value="">Selecionar segmento</option>
              {INDUSTRIES.map((ind) => <option key={ind} value={ind}>{ind}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 block mb-1.5">Cor Principal</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={form.primary_color}
                onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                className="w-10 h-10 rounded-lg border border-white/10 bg-transparent cursor-pointer"
              />
              <span className="text-sm text-gray-400 font-mono">{form.primary_color}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading || !form.name}
              className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Criando..." : "Criar Cliente"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function ClientesPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "paused" | "archived">("all");
  const [showModal, setShowModal] = useState(false);

  const loadUser = useCallback(async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;
    const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single();
    if (profile) setUser({ name: profile.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profile.role });
  }, [supabase]);

  const loadClients = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("clients")
      .select("*")
      .order("name", { ascending: true });
    if (!error && data) setClients(data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadUser();
    loadClients();
  }, [loadUser, loadClients]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const filtered = clients
    .filter((c) => filterStatus === "all" || c.status === filterStatus)
    .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.industry?.toLowerCase().includes(search.toLowerCase()));

  const counts = {
    all: clients.length,
    active: clients.filter((c) => c.status === "active").length,
    paused: clients.filter((c) => c.status === "paused").length,
    archived: clients.filter((c) => c.status === "archived").length,
  };

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Clientes"
          subtitle={`${counts.active} clientes ativos`}
          action={{ label: "Novo Cliente", onClick: () => setShowModal(true) }}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Filtros */}
          <div className="flex items-center gap-4 mb-6">
            {/* Busca */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all"
              />
            </div>

            {/* Status tabs */}
            <div className="flex items-center gap-1 bg-white/3 border border-white/5 rounded-xl p-1">
              {(["all", "active", "paused", "archived"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    filterStatus === s
                      ? "bg-blue-600 text-white"
                      : "text-gray-500 hover:text-gray-300"
                  }`}
                >
                  {s === "all" ? "Todos" : STATUS_CONFIG[s].label} ({counts[s]})
                </button>
              ))}
            </div>
          </div>

          {/* Grid de clientes */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-40 bg-white/3 border border-white/5 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-20 h-20 rounded-2xl bg-white/3 border border-white/5 flex items-center justify-center mb-4">
                <Briefcase className="w-8 h-8 text-gray-700" />
              </div>
              <h3 className="text-gray-400 font-medium mb-2">
                {search ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
              </h3>
              <p className="text-gray-600 text-sm mb-6">
                {search ? "Tente outros termos de busca" : "Adicione o primeiro cliente da GH"}
              </p>
              {!search && (
                <button
                  onClick={() => setShowModal(true)}
                  className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors"
                >
                  <Plus className="w-4 h-4" /> Adicionar Cliente
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((client) => (
                <ClientCard
                  key={client.id}
                  client={client}
                  onClick={() => router.push(`/clientes/${client.id}`)}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {showModal && (
        <NewClientModal
          onClose={() => setShowModal(false)}
          onCreated={loadClients}
        />
      )}
    </div>
  );
}
