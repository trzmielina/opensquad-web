"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search, Copy, Check, Sparkles, Zap, Globe, Code2,
  BarChart2, FileText, Palette, Target, X, HelpCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  fullContent: string;
  prompt: string;
}

const COLOR_MAP: Record<string, { badge: string; card: string; icon: string; button: string }> = {
  amber: { badge: "text-amber-400 bg-amber-500/10 border-amber-500/20", card: "hover:border-amber-500/20", icon: "text-amber-400 bg-amber-500/10", button: "text-amber-400 hover:bg-amber-500/15 border-amber-500/30" },
  pink: { badge: "text-pink-400 bg-pink-500/10 border-pink-500/20", card: "hover:border-pink-500/20", icon: "text-pink-400 bg-pink-500/10", button: "text-pink-400 hover:bg-pink-500/15 border-pink-500/30" },
  green: { badge: "text-green-400 bg-green-500/10 border-green-500/20", card: "hover:border-green-500/20", icon: "text-green-400 bg-green-500/10", button: "text-green-400 hover:bg-green-500/15 border-green-500/30" },
  violet: { badge: "text-violet-400 bg-violet-500/10 border-violet-500/20", card: "hover:border-violet-500/20", icon: "text-violet-400 bg-violet-500/10", button: "text-violet-400 hover:bg-violet-500/15 border-violet-500/30" },
  blue: { badge: "text-blue-400 bg-blue-500/10 border-blue-500/20", card: "hover:border-blue-500/20", icon: "text-blue-400 bg-blue-500/10", button: "text-blue-400 hover:bg-blue-500/15 border-blue-500/30" },
  indigo: { badge: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20", card: "hover:border-indigo-500/20", icon: "text-indigo-400 bg-indigo-500/10", button: "text-indigo-400 hover:bg-indigo-500/15 border-indigo-500/30" },
};

const CATEGORY_MAP: Record<string, { color: string; icon: React.ComponentType<any> }> = {
  "Creative & Design": { color: "pink", icon: Palette },
  "Development & Engineering": { color: "blue", icon: Code2 },
  "Documentation & Office": { color: "amber", icon: FileText },
  "Planning & Workflow": { color: "violet", icon: Target },
  "System Extension": { color: "indigo", icon: Zap },
  "Outros": { color: "green", icon: Sparkles }
};

function getCategoryDetails(category: string) {
  return CATEGORY_MAP[category] || CATEGORY_MAP["Outros"];
}

// Render dynamic parsed markdown elements inside the modal
function renderMarkdown(content: string) {
  if (!content) return null;
  const lines = content.split("\n");
  let inCodeBlock = false;
  let codeBlockContent: string[] = [];

  const elements: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.trim().startsWith("```")) {
      if (inCodeBlock) {
        elements.push(
          <pre key={`code-${i}`} className="bg-black/40 border border-border-color rounded-xl p-4 font-mono text-xs text-foreground/80 overflow-x-auto my-3 leading-relaxed select-all">
            <code>{codeBlockContent.join("\n")}</code>
          </pre>
        );
        codeBlockContent = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockContent.push(line);
      continue;
    }

    // Markdown mappings
    if (line.startsWith("# ")) {
      elements.push(<h1 key={i} className="text-xl font-bold text-white mt-6 mb-3 border-b border-border-color pb-2">{line.replace("# ", "")}</h1>);
    } else if (line.startsWith("## ")) {
      elements.push(<h2 key={i} className="text-lg font-semibold text-white mt-5 mb-2.5">{line.replace("## ", "")}</h2>);
    } else if (line.startsWith("### ")) {
      elements.push(<h3 key={i} className="text-base font-semibold text-gray-200 mt-4 mb-2">{line.replace("### ", "")}</h3>);
    } else if (line.trim().startsWith("- ")) {
      elements.push(<li key={i} className="text-sm text-foreground/80 ml-5 list-disc mb-1.5 leading-relaxed">{line.trim().substring(2)}</li>);
    } else if (line.trim().startsWith("> ")) {
      elements.push(<blockquote key={i} className="border-l-2 border-blue-500 pl-4 py-2 my-4 bg-blue-500/5 text-foreground/80 text-sm rounded-r-xl italic leading-relaxed">{line.trim().substring(2)}</blockquote>);
    } else if (line.trim() === "---") {
      elements.push(<hr key={i} className="border-border-color my-5" />);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(<p key={i} className="text-sm text-foreground/70 mb-3 leading-relaxed">{line}</p>);
    }
  }

  return elements;
}

function SkillCardSkeleton() {
  return (
    <div className="bg-foreground/3 border border-border-color rounded-2xl p-4 animate-pulse">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-9 h-9 rounded-xl bg-foreground/5 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-foreground/10 rounded w-2/3" />
          <div className="h-3 bg-foreground/5 rounded w-full" />
        </div>
      </div>
      <div className="bg-foreground/3 rounded-xl p-3 mb-3 space-y-1.5">
        <div className="h-3 bg-foreground/5 rounded w-full" />
        <div className="h-3 bg-foreground/5 rounded w-5/6" />
      </div>
      <div className="flex gap-2">
        <div className="h-8 bg-foreground/5 rounded-lg flex-1" />
        <div className="h-8 bg-foreground/5 rounded-lg flex-1" />
      </div>
    </div>
  );
}

function SkillCard({ skill, onUse, onClickDetails }: {
  skill: Skill;
  onUse: (prompt: string) => void;
  onClickDetails: (skill: Skill) => void;
}) {
  const [copied, setCopied] = useState(false);
  const catDetails = getCategoryDetails(skill.category);
  const colors = COLOR_MAP[catDetails.color];
  const Icon = catDetails.icon;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(skill.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => onClickDetails(skill)}
      className={`bg-foreground/3 border border-border-color rounded-2xl p-4 transition-all group ${colors.card} hover:bg-white/4 cursor-pointer flex flex-col justify-between h-full`}
    >
      <div>
        <div className="flex items-start gap-3 mb-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colors.icon}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{skill.name}</h3>
            <span className="text-[10px] text-muted block truncate mt-0.5">@{skill.id}</span>
          </div>
        </div>

        <p className="text-xs text-foreground/70 line-clamp-2 leading-relaxed mb-3 min-h-[36px]">
          {skill.description}
        </p>

        {/* Dynamic content preview */}
        <div className="bg-foreground/3 rounded-xl p-3 mb-4 font-mono text-[10px] text-muted line-clamp-3 leading-relaxed h-[56px] overflow-hidden">
          {skill.prompt}
        </div>
      </div>

      <div className="flex gap-2 shrink-0">
        <button onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-foreground/70 hover:text-white bg-foreground/5 hover:bg-foreground/10 rounded-lg transition-all">
          {copied ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> Copiado!</> : <><Copy className="w-3.5 h-3.5" /> Copiar</>}
        </button>
        <button onClick={(e) => { e.stopPropagation(); onUse(skill.prompt); }}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs rounded-lg transition-all border ${colors.button}`}>
          <Sparkles className="w-3.5 h-3.5" /> Usar terminal
        </button>
      </div>
    </motion.div>
  );
}

export default function SkillsPage() {
  const router = useRouter();
  const supabase = createClient();
  
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [modalCopied, setModalCopied] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (!authUser) return;
        const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single();
        if (profile) {
          setUser({
            name: profile.full_name || authUser.email?.split("@")[0] || "Usuário",
            email: authUser.email || "",
            role: profile.role
          });
        }
      } catch (e) {
        console.error("Error loading user profile:", e);
      }
    };
    load();
  }, [supabase]);

  // Fetch dynamic skills from our new API route
  useEffect(() => {
    const fetchSkills = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/skills");
        if (!res.ok) {
          throw new Error("Erro ao carregar o catálogo de skills do servidor.");
        }
        const data = await res.json();
        setSkills(data);
      } catch (err: any) {
        setError(err.message || "Erro desconhecido.");
      } finally {
        setLoading(false);
      }
    };
    fetchSkills();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleUse = (prompt: string) => {
    router.push(`/squads?prompt=${encodeURIComponent(prompt)}`);
  };

  const handleCopyModalContent = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setModalCopied(true);
    setTimeout(() => setModalCopied(false), 2000);
  };

  // Get dynamic categories list based on loaded skills
  const categoriesSet = new Set<string>();
  skills.forEach(s => {
    if (s.category) categoriesSet.add(s.category);
  });
  const categoriesList = Array.from(categoriesSet).sort();

  const totalSkills = skills.length;

  const filteredSkills = skills.filter((s) => {
    const matchesCategory = activeCategory === "all" || s.category === activeCategory;
    const matchesSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.id.toLowerCase().includes(search.toLowerCase()) ||
      s.description.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Group filtered skills by category for organized rendering
  const groupedSkills: Record<string, Skill[]> = {};
  filteredSkills.forEach(s => {
    if (!groupedSkills[s.category]) {
      groupedSkills[s.category] = [];
    }
    groupedSkills[s.category].push(s);
  });

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Skills Catalog"
          subtitle={`${totalSkills} skills dinâmicos lidos do seu sistema`}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Search and Filters */}
          <div className="space-y-4 mb-8">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por id, nome ou descrição..."
                className="w-full bg-foreground/5 border border-border-color rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground/80 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setActiveCategory("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${activeCategory === "all" ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                Todos ({totalSkills})
              </button>
              {categoriesList.map((cat) => (
                <button key={cat} onClick={() => setActiveCategory(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${activeCategory === cat ? "bg-blue-600 text-white" : "bg-foreground/5 border border-border-color text-muted hover:text-foreground/80"}`}>
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Skeleton Loaders */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkillCardSkeleton key={i} />
              ))}
            </div>
          )}

          {/* Error Message */}
          {error && !loading && (
            <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-2xl max-w-lg text-sm text-red-400">
              <HelpCircle className="w-5 h-5 mb-2 shrink-0" />
              <p className="font-semibold">Erro ao carregar os dados</p>
              <p className="text-xs text-red-500/80 mt-1">{error}</p>
            </div>
          )}

          {/* No results */}
          {!loading && !error && filteredSkills.length === 0 && (
            <div className="py-20 text-center text-muted">
              <HelpCircle className="w-8 h-8 mx-auto mb-3 text-muted/80" />
              <p className="text-sm font-medium">Nenhum skill encontrado com estes filtros</p>
              <p className="text-xs text-muted/80 mt-1">Tente ajustar a busca ou limpar a categoria selecionada.</p>
            </div>
          )}

          {/* Render Skills grouped by category */}
          {!loading && !error && (
            <div className="space-y-10">
              {Object.entries(groupedSkills).map(([cat, list]) => {
                const catDetails = getCategoryDetails(cat);
                const colors = COLOR_MAP[catDetails.color];
                return (
                  <div key={cat} className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-3 py-1 rounded-full border font-medium ${colors.badge}`}>
                        {cat}
                      </span>
                      <span className="text-xs text-muted/80">{list.length} skills</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {list.map((skill) => (
                        <SkillCard
                          key={skill.id}
                          skill={skill}
                          onUse={handleUse}
                          onClickDetails={setSelectedSkill}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      {/* Details Modal Drawer */}
      <AnimatePresence>
        {selectedSkill && (
          <div className="fixed inset-0 z-50 flex items-center justify-end">
            {/* Backdrop Blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSkill(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Sidebar drawer content */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="relative w-full max-w-xl h-full bg-card border-l border-border-color flex flex-col shadow-2xl z-10"
            >
              {/* Header */}
              <div className="p-6 border-b border-border-color flex items-center justify-between shrink-0">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${COLOR_MAP[getCategoryDetails(selectedSkill.category).color].icon}`}>
                    {(() => {
                      const Icon = getCategoryDetails(selectedSkill.category).icon;
                      return <Icon className="w-5 h-5" />;
                    })()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-white truncate">{selectedSkill.name}</h2>
                    <span className="text-xs text-muted block truncate mt-0.5">@{selectedSkill.id}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedSkill(null)}
                  className="p-1.5 rounded-lg bg-foreground/5 hover:bg-foreground/10 text-muted hover:text-foreground/80 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable instructions panel */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin scrollbar-thumb-white/5 scrollbar-track-transparent">
                {/* Description */}
                <div className="bg-foreground/3 border border-border-color rounded-2xl p-4 mb-4">
                  <span className="text-[10px] uppercase font-semibold text-blue-400 block mb-1">Sobre esta habilidade</span>
                  <p className="text-sm text-foreground/80 leading-relaxed">{selectedSkill.description}</p>
                </div>

                {/* Rendered Skill Markdown Instructions */}
                <div className="space-y-1 font-sans">
                  {renderMarkdown(selectedSkill.fullContent)}
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-6 border-t border-border-color bg-[#070707] flex gap-3 shrink-0">
                <button onClick={() => handleCopyModalContent(selectedSkill.prompt)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-foreground/80 hover:text-white bg-foreground/5 hover:bg-foreground/10 border border-border-color rounded-xl transition-all">
                  {modalCopied ? <><Check className="w-4 h-4 text-emerald-400" /> Instrução copiada!</> : <><Copy className="w-4 h-4" /> Copiar instruções</>}
                </button>
                <button onClick={() => handleUse(selectedSkill.prompt)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-all shadow-lg shadow-blue-600/10">
                  <Sparkles className="w-4 h-4" /> Carregar no Terminal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
