"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Terminal, Briefcase, Sparkles, BookOpen,
  Activity, Clock, Zap, Users,
  ArrowRight, ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar, StatCard } from "@/components/GHLayout";

interface DashboardStats {
  totalClients: number;
  totalSquads: number;
  totalAgents: number;
  executionsToday: number;
  tokensUsed: number;
  recentExecutions: Array<{
    id: string;
    squad_name: string;
    client_name: string;
    model: string;
    status: string;
    created_at: string;
  }>;
  topClients: Array<{ name: string; count: number }>;
}

const MODES = [
  { id: "redator", label: "Redator", icon: "✍️", color: "from-amber-500/20 to-orange-500/20 border-amber-500/20", href: "/squads?mode=redator" },
  { id: "seo", label: "SEO", icon: "🔍", color: "from-green-500/20 to-emerald-500/20 border-green-500/20", href: "/squads?mode=seo" },
  { id: "social", label: "Social Media", icon: "📱", color: "from-pink-500/20 to-rose-500/20 border-pink-500/20", href: "/squads?mode=social" },
  { id: "copy", label: "Copywriter", icon: "📣", color: "from-violet-500/20 to-purple-500/20 border-violet-500/20", href: "/squads?mode=copy" },
  { id: "designer", label: "Designer", icon: "🎨", color: "from-blue-500/20 to-cyan-500/20 border-blue-500/20", href: "/squads?mode=designer" },
  { id: "analytics", label: "Analytics", icon: "📊", color: "from-indigo-500/20 to-blue-500/20 border-indigo-500/20", href: "/squads?mode=analytics" },
];

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [stats, setStats] = useState<DashboardStats>({
    totalClients: 0,
    totalSquads: 0,
    totalAgents: 0,
    executionsToday: 0,
    tokensUsed: 0,
    recentExecutions: [],
    topClients: [],
  });
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      // Carregar perfil
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", authUser.id)
        .single();

      if (profile) {
        setUser({
          name: profile.full_name || authUser.email?.split("@")[0] || "Usuário",
          email: authUser.email || "",
          role: profile.role || "member",
        });
      }

      // Carregar stats em paralelo
      const [clientsRes, squadsRes, agentsRes, execRes] = await Promise.all([
        supabase.from("clients").select("id, name", { count: "exact" }),
        supabase.from("squads").select("id, name", { count: "exact" }),
        supabase.from("agents").select("id", { count: "exact" }),
        supabase
          .from("execution_history")
          .select(`
            id,
            model,
            status,
            tokens_used,
            created_at,
            squad_id,
            client_id,
            squads (name),
            clients (name)
          `)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

      // Carregar histórico completo para contagem de clientes e tokens
      const { data: allExecs } = await supabase
        .from("execution_history")
        .select("client_id, tokens_used");

      // Today's executions
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayExecs = (execRes.data || []).filter(
        (e) => new Date(e.created_at) >= today
      );

      const totalTokens = allExecs?.reduce((sum, e) => sum + (e.tokens_used || 0), 0) || 0;

      // Calcular frequência de uso de clientes
      const execCounts: Record<string, number> = {};
      if (allExecs) {
        allExecs.forEach((e) => {
          if (e.client_id) {
            execCounts[e.client_id] = (execCounts[e.client_id] || 0) + 1;
          }
        });
      }

      // Mapear clientes mais ativos
      const mappedTopClients = (clientsRes.data || [])
        .map((c) => ({
          name: c.name,
          count: execCounts[c.id] || 0,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Mapear execuções recentes com dados relacionais tratados
      const mappedExecutions = (execRes.data || []).map((e: any) => ({
        id: e.id,
        squad_name: e.squads?.name || "Squad Geral",
        client_name: e.clients?.name || "Cliente Geral",
        model: e.model || "Gemini Flash",
        status: e.status || "completed",
        created_at: e.created_at,
      }));

      setStats({
        totalClients: clientsRes.count || 0,
        totalSquads: squadsRes.count || 0,
        totalAgents: agentsRes.count || 0,
        executionsToday: todayExecs.length,
        tokensUsed: totalTokens,
        recentExecutions: mappedExecutions,
        topClients: mappedTopClients,
      });
    } catch (err) {
      console.error("Erro ao carregar dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const statCards = [
    { label: "Clientes Ativos", value: stats.totalClients, icon: Briefcase, color: "bg-blue-500/10 text-blue-400", trend: undefined },
    { label: "Squads Criados", value: stats.totalSquads, icon: Terminal, color: "bg-violet-500/10 text-violet-400", trend: undefined },
    { label: "Agentes IA", value: stats.totalAgents, icon: Sparkles, color: "bg-amber-500/10 text-amber-400", trend: undefined },
    { label: "Execuções Hoje", value: stats.executionsToday, icon: Zap, color: "bg-emerald-500/10 text-emerald-400", trend: undefined },
  ];

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Dashboard"
          subtitle={`Bem-vindo de volta, ${user.name.split(" ")[0]}`}
          action={{ label: "Novo Squad", onClick: () => router.push("/squads/gestao") }}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {statCards.map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
              >
                <StatCard {...card} loading={loading} />
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Modos de Execução */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-2 bg-card border border-border-color rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Acesso Rápido</h2>
                  <p className="text-xs text-muted mt-0.5">Acione um squad por especialidade</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {MODES.map((mode, i) => (
                  <motion.button
                    key={mode.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.35 + i * 0.05 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => router.push(mode.href)}
                    className={`flex flex-col items-center gap-2 p-4 rounded-xl bg-gradient-to-br border transition-colors hover:brightness-110 ${mode.color}`}
                  >
                    <span className="text-2xl">{mode.icon}</span>
                    <span className="text-xs font-medium text-foreground/80">{mode.label}</span>
                  </motion.button>
                ))}
              </div>

              {/* CTA Terminal */}
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
                onClick={() => router.push("/squads")}
                className="mt-4 w-full flex items-center justify-between px-4 py-3 bg-primary/10 border border-primary/20 rounded-xl hover:bg-primary/15 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <Terminal className="w-4 h-4 text-primary" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-primary">Terminal Avançado</p>
                    <p className="text-xs text-muted">Acesse todos os squads e execute com contexto de cliente</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-primary group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </motion.div>

            {/* Execuções Recentes */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="lg:col-span-2 bg-card border border-border-color rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Atividade Recente</h2>
                  <p className="text-xs text-muted mt-0.5">Últimas execuções de squads na organização</p>
                </div>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-12 bg-foreground/5 rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : stats.recentExecutions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center border border-dashed border-border-color rounded-xl">
                  <Activity className="w-8 h-8 text-muted/65 mb-2" />
                  <p className="text-xs text-muted">Nenhuma execução registrada recentemente</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border-color text-muted pb-2">
                        <th className="py-2 font-medium">Squad</th>
                        <th className="py-2 font-medium">Cliente</th>
                        <th className="py-2 font-medium">Modelo</th>
                        <th className="py-2 font-medium">Data</th>
                        <th className="py-2 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-color text-foreground/80">
                      {stats.recentExecutions.map((exec) => (
                        <tr key={exec.id} className="hover:bg-foreground/5 transition-colors">
                          <td className="py-3 font-medium text-foreground flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                            {exec.squad_name}
                          </td>
                          <td className="py-3 text-foreground/70">{exec.client_name}</td>
                          <td className="py-3 font-mono text-[10px] text-muted">{exec.model}</td>
                          <td className="py-3 text-muted">
                            {new Date(exec.created_at).toLocaleString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="py-3 text-right">
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                              exec.status === "completed" 
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" 
                                : "bg-red-500/10 text-red-500 border-red-500/20"
                            }`}>
                              {exec.status === "completed" ? "Sucesso" : "Falhou"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>

            {/* Painel Lateral */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col gap-4"
            >
              {/* Clientes recentes */}
              <div className="flex-1 bg-card border border-border-color rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-foreground">Clientes</h2>
                  <button
                    onClick={() => router.push("/clientes")}
                    className="text-xs text-primary hover:text-primary/80 flex items-center gap-1 cursor-pointer"
                  >
                    Ver todos <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
                {loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-10 bg-foreground/5 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : stats.totalClients === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-center">
                    <Briefcase className="w-8 h-8 text-muted/50 mb-2" />
                    <p className="text-xs text-muted">Nenhum cliente cadastrado</p>
                    <button
                      onClick={() => router.push("/clientes/novo")}
                      className="mt-3 text-xs text-primary hover:text-primary/80 cursor-pointer"
                    >
                      + Adicionar primeiro cliente
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {stats.topClients.map((client, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-foreground/5 transition-colors cursor-pointer"
                        onClick={() => router.push("/clientes")}
                      >
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary/20 to-violet-500/20 flex items-center justify-center text-xs font-bold text-primary">
                          {client.name.charAt(0)}
                        </div>
                        <p className="text-sm text-foreground/80 flex-1 truncate">{client.name}</p>
                        <span className="text-[10px] text-muted bg-foreground/5 px-2 py-0.5 rounded-full font-mono">
                          {client.count} execs
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status do sistema */}
              <div className="bg-card border border-border-color rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-4 h-4 text-muted" />
                  <h2 className="text-sm font-semibold text-foreground">Sistema</h2>
                </div>
                <div className="space-y-2">
                  {[
                    { label: "Gemini Flash", status: "online" },
                    { label: "GPT-4o", status: "online" },
                    { label: "Claude", status: "online" },
                    { label: "Supabase DB", status: "online" },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center justify-between">
                      <span className="text-xs text-muted">{item.label}</span>
                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs text-emerald-500 font-medium">online</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}
