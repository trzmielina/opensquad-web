"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Settings, User, Building2, Key, Palette, Save, Loader2,
  Eye, EyeOff, CheckCircle2, AlertCircle, Zap, Globe
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

const CONFIG_TABS = [
  { id: "profile", label: "Perfil", icon: User },
  { id: "org", label: "Organização", icon: Building2 },
  { id: "api", label: "Chaves de API", icon: Key },
  { id: "appearance", label: "Aparência", icon: Palette },
];

const MODELS_INFO = [
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", provider: "Google", status: "active", envKey: "GOOGLE_GENERATIVE_AI_API_KEY" },
  { id: "gpt-4o", label: "GPT-4o", provider: "OpenAI", status: "active", envKey: "OPENAI_API_KEY" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini", provider: "OpenAI", status: "active", envKey: "OPENAI_API_KEY" },
  { id: "claude-sonnet-4-5", label: "Claude Sonnet 4.5", provider: "Anthropic", status: "active", envKey: "ANTHROPIC_API_KEY" },
];

interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: string;
  org_id: string | null;
}

interface Org {
  id: string;
  name: string;
  slug: string;
  plan: string;
  logo_url: string | null;
}

export default function ConfigPage() {
  const router = useRouter();
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState("profile");
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [org, setOrg] = useState<Org | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [activeTheme, setActiveTheme] = useState("dark");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("opensquad-theme") || "dark";
      setActiveTheme(savedTheme);
      
      const handleThemeSync = () => {
        setActiveTheme(localStorage.getItem("opensquad-theme") || "dark");
      };
      
      window.addEventListener("opensquad-theme-change", handleThemeSync);
      return () => {
        window.removeEventListener("opensquad-theme-change", handleThemeSync);
      };
    }
  }, []);

  const handleThemeChange = (themeId: string) => {
    setActiveTheme(themeId);
    if (typeof window !== "undefined") {
      localStorage.setItem("opensquad-theme", themeId);
      document.documentElement.setAttribute("data-theme", themeId);
      window.dispatchEvent(new Event("opensquad-theme-change"));
      
      if (themeId === "light") {
        document.documentElement.classList.add("light");
        document.documentElement.classList.remove("dark");
      } else {
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
      }
    }
  };

  // Form states
  const [profileForm, setProfileForm] = useState({ full_name: "" });
  const [orgForm, setOrgForm] = useState({ name: "", slug: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) return;

    const { data: p } = await supabase.from("profiles").select("*").eq("id", authUser.id).single();
    if (p) {
      setProfile(p);
      setProfileForm({ full_name: p.full_name || "" });
      setUser({ name: p.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: p.role });

      if (p.org_id) {
        const { data: o } = await supabase.from("organizations").select("*").eq("id", p.org_id).single();
        if (o) {
          setOrg(o);
          setOrgForm({ name: o.name, slug: o.slug });
        }
      }
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleSaveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    await supabase.from("profiles").update({
      full_name: profileForm.full_name,
      updated_at: new Date().toISOString(),
    }).eq("id", profile.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    loadAll();
  };

  const handleSaveOrg = async () => {
    if (!org) return;
    setSaving(true);
    await supabase.from("organizations").update({
      name: orgForm.name,
      slug: orgForm.slug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      updated_at: new Date().toISOString(),
    }).eq("id", org.id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    loadAll();
  };

  const planBadge = org?.plan === "enterprise"
    ? ("text-violet-400 bg-violet-500/10 border border-violet-500/20")
    : org?.plan === "pro"
      ? ("text-amber-400 bg-amber-500/10 border border-amber-500/20")
      : ("text-foreground/70 bg-foreground/5 border border-border-color");

  const themes = [
    {
      id: "light",
      label: "Light Theme",
      desc: "Limpo, claro e legível",
      active: activeTheme === "light",
      renderMockup: () => (
        <div className="relative w-full h-20 rounded-xl border border-gray-200 bg-gray-50/50 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="h-3.5 border-b border-gray-200 bg-white flex items-center px-1.5 gap-1 shrink-0">
            <div className="w-1 h-1 rounded-full bg-red-400/80" />
            <div className="w-1 h-1 rounded-full bg-yellow-400/80" />
            <div className="w-1 h-1 rounded-full bg-green-400/80" />
            <div className="h-1 w-8 bg-gray-100 rounded-sm ml-1" />
          </div>
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar */}
            <div className="w-6 border-r border-gray-200 bg-white p-0.5 space-y-0.5 shrink-0">
              <div className="h-1 w-full bg-blue-500/10 rounded-sm" />
              <div className="h-1 w-full bg-gray-100 rounded-sm" />
              <div className="h-1 w-full bg-gray-100 rounded-sm" />
            </div>
            {/* Main content grid */}
            <div className="flex-1 p-1 space-y-1 shrink-0">
              <div className="h-1 w-8 bg-gray-200 rounded-sm" />
              <div className="grid grid-cols-2 gap-0.5">
                <div className="h-6 bg-white border border-gray-200 rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-gray-200 rounded-sm" />
                  <div className="h-1.5 w-3 bg-gray-300 rounded-sm" />
                </div>
                <div className="h-6 bg-white border border-gray-200 rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-gray-200 rounded-sm" />
                  <div className="h-1.5 w-3 bg-gray-300 rounded-sm" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "dark",
      label: "Dark Mode",
      desc: "Visual padrão sofisticado",
      active: activeTheme === "dark",
      renderMockup: () => (
        <div className="relative w-full h-20 rounded-xl border border-border-color bg-background overflow-hidden flex flex-col">
          {/* Header */}
          <div className="h-3.5 border-b border-border-color bg-card flex items-center px-1.5 gap-1 shrink-0">
            <div className="w-1 h-1 rounded-full bg-red-400/80" />
            <div className="w-1 h-1 rounded-full bg-yellow-400/80" />
            <div className="w-1 h-1 rounded-full bg-green-400/80" />
            <div className="h-1 w-8 bg-foreground/5 rounded-sm ml-1" />
          </div>
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar */}
            <div className="w-6 border-r border-border-color bg-card p-0.5 space-y-0.5 shrink-0">
              <div className="h-1 w-full bg-blue-500/20 rounded-sm" />
              <div className="h-1 w-full bg-foreground/5 rounded-sm" />
              <div className="h-1 w-full bg-foreground/5 rounded-sm" />
            </div>
            {/* Main content grid */}
            <div className="flex-1 p-1 space-y-1 shrink-0">
              <div className="h-1 w-8 bg-foreground/10 rounded-sm" />
              <div className="grid grid-cols-2 gap-0.5">
                <div className="h-6 bg-foreground/3 border border-border-color rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-foreground/5 rounded-sm" />
                  <div className="h-1.5 w-3 bg-foreground/10 rounded-sm" />
                </div>
                <div className="h-6 bg-foreground/3 border border-border-color rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-foreground/5 rounded-sm" />
                  <div className="h-1.5 w-3 bg-foreground/10 rounded-sm" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: "neon",
      label: "Neon Cyber",
      desc: "Imersivo e criativo em tons neon",
      active: activeTheme === "neon",
      renderMockup: () => (
        <div className="relative w-full h-20 rounded-xl border border-purple-900/30 bg-[#0b0914] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="h-3.5 border-b border-purple-900/30 bg-[#120e25] flex items-center px-1.5 gap-1 shrink-0">
            <div className="w-1 h-1 rounded-full bg-red-400/80" />
            <div className="w-1 h-1 rounded-full bg-yellow-400/80" />
            <div className="w-1 h-1 rounded-full bg-green-400/80" />
            <div className="h-1 w-8 bg-purple-500/10 rounded-sm ml-1" />
          </div>
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar */}
            <div className="w-6 border-r border-purple-900/30 bg-[#120e25] p-0.5 space-y-0.5 shrink-0">
              <div className="h-1 w-full bg-purple-500/20 rounded-sm" />
              <div className="h-1 w-full bg-foreground/5 rounded-sm" />
              <div className="h-1 w-full bg-foreground/5 rounded-sm" />
            </div>
            {/* Main content grid */}
            <div className="flex-1 p-1 space-y-1 shrink-0">
              <div className="h-1 w-8 bg-foreground/10 rounded-sm" />
              <div className="grid grid-cols-2 gap-0.5">
                <div className="h-6 bg-[#120e25] border border-purple-500/15 rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-purple-500/10 rounded-sm" />
                  <div className="h-1.5 w-3 bg-purple-500/20 rounded-sm" />
                </div>
                <div className="h-6 bg-[#120e25] border border-purple-500/15 rounded p-0.5 space-y-0.5">
                  <div className="h-0.5 w-2 bg-purple-500/10 rounded-sm" />
                  <div className="h-1.5 w-3 bg-purple-500/20 rounded-sm" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar title="Configurações" subtitle="Gerencie seu perfil e a organização" />

        <div className="flex-1 flex overflow-hidden">
          {/* Tabs lateral */}
          <div className="w-52 border-r border-border-color py-6 px-3 shrink-0 bg-card text-muted">
            <div className="space-y-1">
              {CONFIG_TABS.map((tab) => (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    activeTab === tab.id
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "text-muted hover:text-foreground/80 hover:bg-foreground/5 border border-transparent"
                  }`}>
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conteúdo */}
          <main className="flex-1 overflow-y-auto p-8 bg-background">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-2xl animate-pulse bg-foreground/3" />)}
              </div>
            ) : (
              <>
                {/* TAB: Perfil */}
                {activeTab === "profile" && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg space-y-6">
                    <div>
                      <h2 className="text-base font-semibold mb-1 text-foreground">Seu Perfil</h2>
                      <p className="text-sm text-muted">Informações visíveis para a equipe</p>
                    </div>

                    {/* Avatar */}
                    <div className="flex items-center gap-4 p-4 border border-border-color rounded-2xl bg-foreground/3">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-2xl font-bold text-white shadow-md">
                        {(profileForm.full_name || user.name).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{user.name}</p>
                        <p className="text-xs text-muted">{user.email}</p>
                        <p className="text-xs mt-1 text-muted">Avatar sincronizado com o Google</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium block mb-1.5 text-foreground/80">Nome completo</label>
                      <input value={profileForm.full_name} onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                        placeholder="Seu nome"
                        className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-muted/40 transition-all focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30" />
                    </div>

                    <div>
                      <label className={`text-xs font-medium block mb-1.5 ${activeTheme === "light" ? "text-muted/80" : "text-foreground/70"}`}>Papel na organização</label>
                      <div className="px-4 py-2.5 bg-foreground/5 border border-border-color rounded-xl text-sm capitalize text-foreground/70">
                        {profile?.role || "member"}
                      </div>
                      <p className={`text-xs mt-1 ${activeTheme === "light" ? "text-foreground/70" : "text-muted/80"}`}>O papel só pode ser alterado por um Admin</p>
                    </div>

                    <button onClick={handleSaveProfile} disabled={saving}
                      className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50 cursor-pointer shadow-sm shadow-blue-500/10">
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
                      {saving ? "Salvando..." : saved ? "Salvo!" : "Salvar Perfil"}
                    </button>
                  </motion.div>
                )}

                {/* TAB: Organização */}
                {activeTab === "org" && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-lg space-y-6">
                    <div>
                      <h2 className={`text-base font-semibold mb-1 ${activeTheme === "light" ? "text-gray-900" : "text-white"}`}>Organização</h2>
                      <p className="text-sm text-muted">Configurações da conta da GH</p>
                    </div>

                    {!org ? (
                      <div className="p-6 bg-amber-500/5 border border-amber-500/20 rounded-2xl">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm text-amber-300 font-medium mb-1">Organização não configurada</p>
                            <p className="text-xs text-amber-400/70">
                              Execute o PASSO 6 do arquivo <code>supabase_gh_schema.sql</code> para criar a organização GH e vincular seu usuário como admin.
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Plan badge */}
                        <div className="flex items-center justify-between p-4 border border-border-color rounded-2xl bg-foreground/3">
                          <div>
                            <p className="text-xs text-muted mb-1">Plano atual</p>
                            <span className={`text-sm font-semibold px-3 py-1 rounded-full border capitalize ${planBadge}`}>
                              {org.plan}
                            </span>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-muted">ID da Org</p>
                            <p className="text-xs font-mono mt-0.5 text-muted">{org.id.slice(0, 16)}...</p>
                          </div>
                        </div>

                        <div>
                          <label className={`text-xs font-medium block mb-1.5 ${activeTheme === "light" ? "text-muted/80" : "text-foreground/70"}`}>Nome da organização</label>
                          <input value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                            className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground transition-all focus:outline-none focus:border-primary/50"
                            disabled={user.role !== "admin"} />
                        </div>

                        <div>
                          <label className={`text-xs font-medium block mb-1.5 ${activeTheme === "light" ? "text-muted/80" : "text-foreground/70"}`}>Slug (URL amigável)</label>
                          <div className="flex items-center bg-foreground/5 border border-border-color rounded-xl overflow-hidden focus-within:border-primary/50 transition-all">
                            <span className="text-sm px-3 border-r border-border-color text-muted/80 bg-foreground/3">gh-squads.app/</span>
                            <input value={orgForm.slug} onChange={(e) => setOrgForm({ ...orgForm, slug: e.target.value })}
                              className="flex-1 bg-transparent px-3 py-2.5 text-sm focus:outline-none"
                              disabled={user.role !== "admin"} />
                          </div>
                        </div>

                        {user.role === "admin" && (
                          <button onClick={handleSaveOrg} disabled={saving}
                            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50 cursor-pointer shadow-sm shadow-blue-500/10">
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : saved ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Save className="w-4 h-4" />}
                            {saving ? "Salvando..." : saved ? "Salvo!" : "Salvar Organização"}
                          </button>
                        )}
                      </>
                    )}
                  </motion.div>
                )}

                {/* TAB: Chaves de API */}
                {activeTab === "api" && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl space-y-6">
                    <div>
                      <h2 className={`text-base font-semibold mb-1 ${activeTheme === "light" ? "text-gray-900" : "text-white"}`}>Chaves de API</h2>
                      <p className="text-sm text-muted">Configure no arquivo <code className="text-blue-400 font-mono">.env.local</code> na raiz do projeto</p>
                    </div>

                    {/* Modelos disponíveis */}
                    <div className="space-y-3">
                      {MODELS_INFO.map((m) => (
                        <div key={m.id} className="flex items-center gap-4 p-4 border border-border-color rounded-2xl bg-foreground/3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-sm font-medium text-foreground">{m.label}</p>
                              <span className="text-xs text-muted">· {m.provider}</span>
                            </div>
                            <p className="text-xs font-mono text-muted">{m.envKey}=...</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-xs text-emerald-600 font-medium">configurado</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* .env template */}
                    <div className="p-4 border border-border-color rounded-2xl bg-card">
                      <p className="text-xs mb-2 font-semibold text-muted">Template do .env.local</p>
                      <pre className="text-xs leading-relaxed whitespace-pre-wrap font-mono text-foreground/70">{`# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key

# Google (Gemini)
GOOGLE_GENERATIVE_AI_API_KEY=AIza...

# OpenAI
OPENAI_API_KEY=sk-...

# Anthropic (Claude)
ANTHROPIC_API_KEY=sk-ant-...`}</pre>
                    </div>
                  </motion.div>
                )}

                {/* TAB: Aparência */}
                {activeTab === "appearance" && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl space-y-6">
                    <div>
                      <h2 className={`text-base font-semibold mb-1 ${activeTheme === "light" ? "text-gray-900" : "text-white"}`}>Aparência</h2>
                      <p className="text-sm text-muted">Tema e personalização visual</p>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      {themes.map((theme) => (
                        <button key={theme.id}
                          onClick={() => handleThemeChange(theme.id)}
                          className={`relative p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer overflow-hidden ${
                            theme.active 
                              ? "border-primary bg-primary/5" 
                              : "border-border-color hover:border-primary/30 bg-card/30"
                          }`}>
                          <div className="w-full mb-3">
                            {theme.renderMockup()}
                          </div>
                          
                          <div className="pr-5">
                            <p className={`text-sm font-semibold transition-colors ${
                              theme.active 
                                ? "text-primary" 
                                : "text-foreground"
                            }`}>{theme.label}</p>
                            <p className="text-xs mt-0.5 leading-snug text-muted">{theme.desc}</p>
                          </div>

                          {theme.active && (
                            <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    <p className="text-xs text-muted">Mais temas em breve.</p>
                  </motion.div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
