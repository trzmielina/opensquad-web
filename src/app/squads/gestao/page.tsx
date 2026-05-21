"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Terminal, Edit3, Trash2, AlertCircle, Loader2, Save, Building, Users, Activity, Network, ListOrdered } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar } from "@/components/GHLayout";
import { GHTopBar } from "@/components/GHLayout";

interface Agent {
  id: string;
  name: string;
  role: string;
  specialty: string;
}

interface SquadAgent {
  agent_id: string;
  execution_order: number;
  agents?: Agent | null;
}

interface Squad {
  id: string;
  name: string;
  description: string;
  pipeline_type: string;
  pipeline_instructions: string;
  is_active: boolean;
  client_id: string | null;
  clients?: { name: string } | null;
  squad_agents?: SquadAgent[];
}

interface Client {
  id: string;
  name: string;
}

const PIPELINE_TYPES = [
  { id: "sequential", label: "Sequencial", icon: ListOrdered, desc: "Agentes executam um após o outro, passando o bastão." },
  { id: "parallel", label: "Paralelo", icon: Activity, desc: "Todos os agentes opinam ao mesmo tempo sobre a tarefa." },
  { id: "hybrid", label: "Híbrido", icon: Network, desc: "Execução livre, o LLM decide quem chamar." },
];

function SquadCard({ squad, onEdit, onDelete, onToggle, router }: {
  squad: Squad;
  onEdit: (s: Squad) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, active: boolean) => void;
  router: any;
}) {
  const pipeline = PIPELINE_TYPES.find(p => p.id === squad.pipeline_type) || PIPELINE_TYPES[0];
  const PipelineIcon = pipeline.icon;
  
  // Ordena a party pelo execution_order
  const party = [...(squad.squad_agents || [])].sort((a, b) => a.execution_order - b.execution_order);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-card border border-border-color rounded-2xl overflow-hidden hover:border-blue-500/30 transition-all group flex flex-col"
    >
      <div className="p-5 flex-1">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground truncate">{squad.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => onEdit(squad)} className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100" title="Editar">
              <Edit3 className="w-4 h-4" />
            </button>
            <button onClick={() => onDelete(squad.id)} className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100" title="Excluir">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-sm text-foreground/70 mb-4 line-clamp-2 h-10">
          {squad.description || "Sem descrição definida para esta party."}
        </p>

        <div className="flex flex-wrap gap-2 mb-4">
          <div className="flex items-center gap-1.5 px-2 py-1 bg-foreground/5 rounded-lg text-xs font-medium text-muted">
            <Building className="w-3 h-3" />
            <span className="truncate max-w-[120px]">{squad.clients?.name || "Uso Interno / Geral"}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-1 bg-foreground/5 rounded-lg text-xs font-medium text-muted" title={pipeline.desc}>
            <PipelineIcon className="w-3 h-3" />
            <span className="truncate">{pipeline.label}</span>
          </div>
        </div>

        {/* Exibição da Party (Agentes) */}
        <div className="mt-4 pt-4 border-t border-border-color/50">
          <p className="text-[10px] uppercase tracking-wider text-muted font-semibold mb-2">Party ({party.length} agentes)</p>
          {party.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {party.map((sa, idx) => (
                <div key={sa.agent_id} className="flex items-center gap-1.5 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-400">
                  <span className="opacity-50 text-[10px]">{idx + 1}.</span>
                  <span className="font-medium">{sa.agents?.name || "Agente Desconhecido"}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted/60 italic">Nenhum agente na party.</p>
          )}
        </div>
      </div>

      <div className="px-5 py-3 bg-foreground/5 border-t border-border-color flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <button onClick={() => onToggle(squad.id, !squad.is_active)} className={`relative w-8 h-4 rounded-full transition-colors ${squad.is_active ? "bg-blue-500" : "bg-foreground/10"}`}>
            <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${squad.is_active ? "left-4" : "left-0.5"}`} />
          </button>
          <span className="text-xs font-medium text-muted">{squad.is_active ? "Ativo" : "Inativo"}</span>
        </div>

        <button onClick={() => router.push(`/squads?squadId=${squad.id}&clientId=${squad.client_id || ""}&prompt=Olá, squad ${squad.name}!`)} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium transition-colors">
          <Terminal className="w-3 h-3" /> Deploy Squad
        </button>
      </div>
    </motion.div>
  );
}

function SquadModal({ squad, orgId, clients, availableAgents, onClose, onSaved }: {
  squad?: Squad;
  orgId: string;
  clients: Client[];
  availableAgents: Agent[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  // Estado base do Squad
  const [form, setForm] = useState({
    name: squad?.name || "",
    description: squad?.description || "",
    pipeline_type: squad?.pipeline_type || "sequential",
    client_id: squad?.client_id || "",
    pipeline_instructions: squad?.pipeline_instructions || "",
    is_active: squad ? squad.is_active : true,
  });

  // Estado da Party (lista de IDs de agentes na ordem desejada)
  const [party, setParty] = useState<string[]>([]);

  useEffect(() => {
    if (squad && squad.squad_agents) {
      const sorted = [...squad.squad_agents].sort((a, b) => a.execution_order - b.execution_order);
      setParty(sorted.map(sa => sa.agent_id));
    }
  }, [squad]);

  const toggleAgent = (agentId: string) => {
    if (party.includes(agentId)) {
      setParty(party.filter(id => id !== agentId));
    } else {
      setParty([...party, agentId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (party.length === 0) {
      setError("Você precisa adicionar pelo menos 1 agente à party do squad.");
      return;
    }
    
    setLoading(true);
    setError("");

    try {
      const squadPayload = {
        org_id: orgId,
        name: form.name,
        description: form.description,
        pipeline_type: form.pipeline_type,
        client_id: form.client_id || null,
        pipeline_instructions: form.pipeline_instructions,
        is_active: form.is_active,
        updated_at: new Date().toISOString(),
      };

      let currentSquadId = squad?.id;

      if (squad) {
        const { error: err } = await supabase.from("squads").update(squadPayload).eq("id", squad.id);
        if (err) throw err;
      } else {
        const { data, error: err } = await supabase.from("squads").insert([squadPayload]).select("id").single();
        if (err) throw err;
        currentSquadId = data.id;
      }

      if (currentSquadId) {
        // Deleta relações antigas e recria a party
        await supabase.from("squad_agents").delete().eq("squad_id", currentSquadId);
        
        const partyPayload = party.map((agentId, index) => ({
          squad_id: currentSquadId,
          agent_id: agentId,
          execution_order: index
        }));
        
        if (partyPayload.length > 0) {
          const { error: pErr } = await supabase.from("squad_agents").insert(partyPayload);
          if (pErr) throw pErr;
        }
      }

      onSaved();
      onClose();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro ao salvar squad");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-card border border-border-color rounded-2xl p-6 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-500" />
            {squad ? "Editar Squad & Party" : "Montar Novo Squad"}
          </h2>
          <button onClick={onClose} className="text-muted hover:text-foreground">✕</button>
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Sessão 1: Identidade */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-blue-400 uppercase tracking-wider border-b border-border-color pb-2">1. Identidade do Squad</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-foreground/80 block mb-1.5">Nome do Squad *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex: Time de Lançamento" className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-blue-500/50" required />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground/80 block mb-1.5">Cliente Base (Contexto)</label>
                <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-blue-500/50">
                  <option value="" className="bg-card">Geral / Sem cliente</option>
                  {clients.map(c => <option key={c.id} value={c.id} className="bg-card">{c.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground/80 block mb-1.5">Descrição</label>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Qual o objetivo desta equipe?" className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-blue-500/50" />
            </div>
          </div>

          {/* Sessão 2: Montagem da Party */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-amber-400 uppercase tracking-wider border-b border-border-color pb-2">2. Formar a Party (Agentes)</h3>
            <div className="bg-foreground/5 border border-border-color rounded-xl p-4">
              <p className="text-xs text-muted mb-3">Selecione os agentes que farão parte deste Squad. A ordem de seleção define a ordem de execução no modo sequencial.</p>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {availableAgents.map((agent) => {
                  const isSelected = party.includes(agent.id);
                  const orderIndex = party.indexOf(agent.id) + 1;
                  return (
                    <button
                      key={agent.id}
                      type="button"
                      onClick={() => toggleAgent(agent.id)}
                      className={`text-left p-2.5 rounded-xl border transition-all flex items-start gap-2 ${
                        isSelected ? "bg-amber-500/10 border-amber-500/30" : "bg-card border-border-color hover:border-muted/30"
                      }`}
                    >
                      <div className={`w-5 h-5 shrink-0 rounded flex items-center justify-center text-[10px] font-bold ${
                        isSelected ? "bg-amber-500 text-amber-950" : "bg-foreground/10 text-muted"
                      }`}>
                        {isSelected ? orderIndex : "+"}
                      </div>
                      <div className="overflow-hidden">
                        <p className={`text-sm font-medium truncate ${isSelected ? "text-amber-400" : "text-foreground"}`}>{agent.name}</p>
                        <p className="text-[10px] text-muted truncate">{agent.role}</p>
                      </div>
                    </button>
                  );
                })}
                {availableAgents.length === 0 && (
                  <div className="col-span-3 text-center py-4 text-sm text-muted">
                    Nenhum agente criado. Vá em "Agentes IA" para criar especialistas primeiro.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sessão 3: Pipeline e Regras */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider border-b border-border-color pb-2">3. Regras e Pipeline</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-foreground/80 block mb-1.5">Estratégia de Pipeline</label>
                <select value={form.pipeline_type} onChange={(e) => setForm({ ...form, pipeline_type: e.target.value })} className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-emerald-500/50">
                  {PIPELINE_TYPES.map(p => <option key={p.id} value={p.id} className="bg-card">{p.label}</option>)}
                </select>
                <p className="text-[10px] text-muted mt-1">{PIPELINE_TYPES.find(p => p.id === form.pipeline_type)?.desc}</p>
              </div>
              <div>
                <label className="text-xs font-medium text-foreground/80 block mb-1.5">Instruções Globais (Overmind)</label>
                <textarea value={form.pipeline_instructions} onChange={(e) => setForm({ ...form, pipeline_instructions: e.target.value })} placeholder="Ex: O Redator escreve, depois o Designer avalia se cabe imagem." rows={3} className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-3 text-sm text-foreground font-mono focus:outline-none focus:border-emerald-500/50 resize-y" />
              </div>
            </div>
          </div>

          {/* Rodapé */}
          <div className="pt-4 border-t border-border-color flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setForm({ ...form, is_active: !form.is_active })} className={`relative w-10 h-5 rounded-full transition-colors ${form.is_active ? "bg-blue-600" : "bg-foreground/10"}`}>
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${form.is_active ? "left-5" : "left-0.5"}`} />
              </button>
              <label className="text-sm text-foreground/70">Squad ativo</label>
            </div>

            <div className="flex gap-3">
              <button type="button" onClick={onClose} className="px-5 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-sm transition-colors">
                Cancelar
              </button>
              <button type="submit" disabled={loading || !form.name || party.length === 0} className="flex items-center justify-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-xl text-sm transition-colors disabled:opacity-50">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {loading ? "Salvando..." : "Salvar Squad"}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function SquadsGestaoPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [orgId, setOrgId] = useState("");
  const [squads, setSquads] = useState<Squad[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editingSquad, setEditingSquad] = useState<Squad | undefined>();

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;

    const [profileRes, squadsRes, clientsRes, agentsRes] = await Promise.all([
      supabase.from("profiles").select("full_name, role, org_id").eq("id", authUser.id).single(),
      supabase.from("squads").select(`
        *, 
        clients(name),
        squad_agents(agent_id, execution_order, agents(name, role, specialty))
      `).order("created_at", { ascending: false }),
      supabase.from("clients").select("id, name").order("name", { ascending: true }),
      supabase.from("agents").select("id, name, role, specialty").eq("is_active", true).order("name", { ascending: true })
    ]);

    if (profileRes.data) {
      setUser({ name: profileRes.data.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profileRes.data.role });
      setOrgId(profileRes.data.org_id || "");
    }
    if (squadsRes.data) setSquads(squadsRes.data);
    if (clientsRes.data) setClients(clientsRes.data);
    if (agentsRes.data) setAgents(agentsRes.data);
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este Squad? Esta ação não pode ser desfeita.")) return;
    await supabase.from("squads").delete().eq("id", id);
    loadAll();
  };

  const handleToggle = async (id: string, active: boolean) => {
    await supabase.from("squads").update({ is_active: active, updated_at: new Date().toISOString() }).eq("id", id);
    loadAll();
  };

  const handleEdit = (squad: Squad) => {
    setEditingSquad(squad);
    setShowModal(true);
  };

  const filtered = squads
    .filter((s) => filterType === "all" || s.pipeline_type === filterType)
    .filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()) || (s.clients?.name || "").toLowerCase().includes(search.toLowerCase()));

  const activeCount = squads.filter((s) => s.is_active).length;

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Gestão de Squads"
          subtitle={`${activeCount} squads ativos · ${squads.length} total`}
          action={{ label: "Montar Squad", onClick: () => { setEditingSquad(undefined); setShowModal(true); } }}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Filtros */}
          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input value={search} onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar squads ou clientes..."
                  className="w-full bg-foreground/5 border border-border-color rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground/80 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setFilterType("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${filterType === "all" ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                Todos ({squads.length})
              </button>
              {PIPELINE_TYPES.map((p) => {
                const count = squads.filter((s) => s.pipeline_type === p.id).length;
                if (count === 0) return null;
                const Icon = p.icon;
                return (
                  <button key={p.id} onClick={() => setFilterType(p.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all flex items-center gap-1.5 ${filterType === p.id ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                    <Icon className="w-3 h-3" /> {p.label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-56 bg-foreground/3 rounded-2xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <Users className="w-12 h-12 text-muted/60 mb-4" />
              <p className="text-foreground/70 font-medium mb-2">{search ? "Nenhum squad encontrado" : "Nenhum squad configurado"}</p>
              <p className="text-muted/80 text-sm mb-6 max-w-sm">
                {search ? "Tente outros termos" : "Monte sua primeira Party juntando seus Agentes IA em um Squad."}
              </p>
              {!search && (
                <button onClick={() => { setEditingSquad(undefined); setShowModal(true); }}
                  className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors">
                  <Plus className="w-4 h-4" /> Montar primeiro squad
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((squad) => (
                <SquadCard
                  key={squad.id}
                  squad={squad}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggle={handleToggle}
                  router={router}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {showModal && (
        <SquadModal
          squad={editingSquad}
          orgId={orgId}
          clients={clients}
          availableAgents={agents}
          onClose={() => { setShowModal(false); setEditingSquad(undefined); }}
          onSaved={loadAll}
        />
      )}
    </div>
  );
}
