"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Users, Plus, Search, Mail, Shield, ShieldCheck, ShieldAlert,
  Loader2, X, Save, Pencil, Trash2, Check, UserCheck, UserX
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

const ROLES = [
  { id: "admin", label: "Admin", desc: "Acesso total à plataforma", icon: ShieldCheck, color: "text-red-400 bg-red-500/10 border-red-500/20" },
  { id: "manager", label: "Manager", desc: "Gerencia clientes e squads", icon: Shield, color: "text-amber-400 bg-amber-500/10 border-amber-500/20" },
  { id: "member", label: "Membro", desc: "Executa tarefas e usa o terminal", icon: ShieldAlert, color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
];

interface Collaborator {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  is_active: boolean;
  org_id: string | null;
  created_at: string;
  email?: string;
}

function RoleBadge({ role }: { role: string }) {
  const r = ROLES.find((x) => x.id === role);
  if (!r) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${r.color}`}>
      <r.icon className="w-3 h-3" />
      {r.label}
    </span>
  );
}

function CollaboratorCard({ collab, onEdit, onToggle, onRemove, isCurrentUser }: {
  collab: Collaborator;
  onEdit: (c: Collaborator) => void;
  onToggle: (id: string, active: boolean) => void;
  onRemove: (id: string) => void;
  isCurrentUser: boolean;
}) {
  const initials = collab.full_name?.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-4 p-4 bg-foreground/3 border border-border-color rounded-2xl hover:border-border-color transition-all group ${!collab.is_active ? "opacity-50" : ""}`}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        {collab.avatar_url ? (
          <img src={collab.avatar_url} alt={collab.full_name} className="w-10 h-10 rounded-xl object-cover" />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-sm font-bold text-white">
            {initials}
          </div>
        )}
        <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#050505] ${collab.is_active ? "bg-emerald-500" : "bg-gray-600"}`} />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate">{collab.full_name || "Sem nome"}</p>
          {isCurrentUser && <span className="text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full">Você</span>}
        </div>
        <RoleBadge role={collab.role} />
      </div>

      {/* Status */}
      <div className="text-xs text-muted/80 hidden md:block shrink-0">
        {new Date(collab.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
      </div>

      {/* Ações */}
      {!isCurrentUser && (
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={() => onToggle(collab.id, !collab.is_active)}
            className={`p-1.5 rounded-lg transition-colors ${collab.is_active ? "text-emerald-500 hover:bg-emerald-500/10" : "text-muted/80 hover:bg-foreground/5"}`}
            title={collab.is_active ? "Desativar" : "Ativar"}>
            {collab.is_active ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
          </button>
          <button onClick={() => onEdit(collab)}
            className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors">
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => onRemove(collab.id)}
            className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </motion.div>
  );
}

function EditRoleModal({ collab, onClose, onSaved }: {
  collab: Collaborator;
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const [role, setRole] = useState(collab.role);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    await supabase.from("profiles").update({ role, updated_at: new Date().toISOString() }).eq("id", collab.id);
    setLoading(false);
    onSaved();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border-color rounded-2xl w-full max-w-md shadow-2xl"
      >
        <div className="flex items-center justify-between p-5 border-b border-border-color">
          <h2 className="text-base font-semibold text-white">Alterar Papel — {collab.full_name}</h2>
          <button onClick={onClose} className="p-1.5 text-muted hover:text-white transition-colors"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-5 space-y-3">
          {ROLES.map((r) => (
            <button key={r.id} onClick={() => setRole(r.id)}
              className={`w-full flex items-center gap-3 p-3.5 rounded-xl border transition-all ${role === r.id ? r.color : "bg-foreground/3 border-border-color text-muted hover:border-border-color"}`}>
              <r.icon className="w-5 h-5 shrink-0" />
              <div className="text-left flex-1">
                <p className="text-sm font-medium">{r.label}</p>
                <p className="text-xs opacity-70">{r.desc}</p>
              </div>
              {role === r.id && <Check className="w-4 h-4 ml-auto" />}
            </button>
          ))}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-sm transition-colors">
              Cancelar
            </button>
            <button onClick={handleSave} disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {loading ? "Salvando..." : "Confirmar"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function InvitePanel({ orgId }: { orgId: string }) {
  const [copied, setCopied] = useState(false);
  const inviteUrl = typeof window !== "undefined" ? `${window.location.origin}/login?org=${orgId}` : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-foreground/3 border border-border-color rounded-2xl p-5 mb-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white mb-1">Convidar Colaboradores</h3>
          <p className="text-xs text-muted max-w-md">
            Compartilhe o link abaixo com sua equipe. Após o primeiro login com Google, acesse o SQL Editor do Supabase e atualize o <code className="text-blue-400">org_id</code> do novo usuário.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-foreground/5 border border-border-color rounded-lg px-3 py-2 text-xs text-muted font-mono max-w-xs truncate">
            {inviteUrl || "Carregando..."}
          </div>
          <button onClick={handleCopy}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs rounded-lg transition-all ${copied ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400" : "bg-foreground/5 border border-border-color text-foreground/70 hover:text-white"}`}>
            {copied ? <><Check className="w-3.5 h-3.5" /> Copiado!</> : <>Copiar link</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ColaboradoresPage() {
  const router = useRouter();
  const supabase = createClient();
  const [currentUserId, setCurrentUserId] = useState("");
  const [orgId, setOrgId] = useState("");
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [editingCollab, setEditingCollab] = useState<Collaborator | undefined>();

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;
    setCurrentUserId(authUser.id);

    const { data: profile } = await supabase.from("profiles").select("full_name, role, org_id").eq("id", authUser.id).single();
    if (profile) {
      setUser({ name: profile.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profile.role });
      setOrgId(profile.org_id || "");

      if (profile.org_id) {
        const { data: collabs } = await supabase
          .from("profiles")
          .select("*")
          .eq("org_id", profile.org_id)
          .order("created_at", { ascending: true });
        setCollaborators(collabs || []);
      }
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleToggle = async (id: string, active: boolean) => {
    await supabase.from("profiles").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id", id);
    loadAll();
  };

  const handleRemove = async (id: string) => {
    if (!confirm("Remover este colaborador da organização? Ele perderá acesso à plataforma.")) return;
    await supabase.from("profiles").update({ org_id: null, updated_at: new Date().toISOString() }).eq("id", id);
    loadAll();
  };

  const isAdmin = user.role === "admin";

  const filtered = collaborators
    .filter((c) => roleFilter === "all" || c.role === roleFilter)
    .filter((c) => !search || (c.full_name || "").toLowerCase().includes(search.toLowerCase()));

  const adminCount = collaborators.filter((c) => c.role === "admin").length;
  const managerCount = collaborators.filter((c) => c.role === "manager").length;
  const memberCount = collaborators.filter((c) => c.role === "member").length;
  const activeCount = collaborators.filter((c) => c.is_active).length;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Colaboradores"
          subtitle={`${activeCount} ativos · ${collaborators.length} total na organização`}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Painel de convite */}
          {isAdmin && orgId && <InvitePanel orgId={orgId} />}

          {/* Stats de papéis */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            {[
              { label: "Admins", count: adminCount, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
              { label: "Managers", count: managerCount, color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20" },
              { label: "Membros", count: memberCount, color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/20" },
            ].map((stat) => (
              <div key={stat.label} className={`flex items-center justify-between p-4 rounded-2xl border ${stat.bg}`}>
                <span className="text-sm text-foreground/70">{stat.label}</span>
                <span className={`text-2xl font-bold ${stat.color}`}>{stat.count}</span>
              </div>
            ))}
          </div>

          {/* Busca e filtros */}
          <div className="flex items-center gap-3 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nome..."
                className="w-full bg-foreground/5 border border-border-color rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground/80 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
            </div>
            <div className="flex gap-2">
              {[{ id: "all", label: "Todos" }, ...ROLES.map((r) => ({ id: r.id, label: r.label }))].map((f) => (
                <button key={f.id} onClick={() => setRoleFilter(f.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${roleFilter === f.id ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lista */}
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => <div key={i} className="h-16 bg-foreground/3 rounded-2xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Users className="w-12 h-12 text-muted/60 mb-4" />
              <p className="text-foreground/70 font-medium mb-2">Nenhum colaborador encontrado</p>
              <p className="text-muted/80 text-sm">
                {!orgId ? "Você ainda não está vinculado a uma organização. Execute o PASSO 6 do schema SQL." : "Compartilhe o link de convite para adicionar colaboradores."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((c) => (
                <CollaboratorCard
                  key={c.id}
                  collab={c}
                  onEdit={setEditingCollab}
                  onToggle={handleToggle}
                  onRemove={handleRemove}
                  isCurrentUser={c.id === currentUserId}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {editingCollab && (
        <EditRoleModal
          collab={editingCollab}
          onClose={() => setEditingCollab(undefined)}
          onSaved={loadAll}
        />
      )}
    </div>
  );
}
