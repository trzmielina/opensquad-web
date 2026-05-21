"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen, Search, ExternalLink, Copy, Check,
  Sparkles, Zap, Globe, Code2, BarChart2, Mic,
  Palette, Target, FileText, MessageSquare, Camera,
  Hash, Mail, TrendingUp, Shield
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";

const SKILLS_CATALOG = [
  {
    category: "Conteúdo & Redação",
    color: "amber",
    skills: [
      { id: "blog-post", name: "Blog Post SEO", desc: "Artigos longos otimizados para busca orgânica e AEO", icon: FileText, prompt: "Escreva um blog post SEO de {X} palavras sobre {TEMA} para o cliente {CLIENTE}. Inclua H2/H3 semânticos, CTA no final e optimize para a palavra-chave '{KEYWORD}'." },
      { id: "email-mkt", name: "Email Marketing", desc: "Campanhas de email para nutrição e conversão", icon: Mail, prompt: "Crie um email marketing para {CLIENTE} com objetivo de {OBJETIVO}. Tom de voz: {TOM}. Inclua assunto, pré-header, corpo e CTA." },
      { id: "press-release", name: "Press Release", desc: "Comunicados de imprensa profissionais", icon: Mic, prompt: "Escreva um press release para {CLIENTE} sobre {ASSUNTO}. Formato jornalístico, lead invertido, máximo 400 palavras." },
      { id: "product-description", name: "Descrição de Produto", desc: "Textos persuasivos para e-commerce", icon: Target, prompt: "Crie uma descrição de produto para {PRODUTO} do cliente {CLIENTE}. Destaque {BENEFICIOS}. Tom: {TOM}. Inclua palavras-chave: {KEYWORDS}." },
    ]
  },
  {
    category: "Social Media",
    color: "pink",
    skills: [
      { id: "instagram-post", name: "Post Instagram", desc: "Legenda + hashtags para feed e carrossel", icon: Camera, prompt: "Crie um post para o Instagram de {CLIENTE} sobre {ASSUNTO}. Inclua legenda engajante, emojis estratégicos e 20 hashtags relevantes." },
      { id: "linkedin-post", name: "Post LinkedIn", desc: "Conteúdo profissional para LinkedIn", icon: MessageSquare, prompt: "Escreva um post profissional para o LinkedIn de {CLIENTE} ou {PESSOA} sobre {TEMA}. Tom: autoridade + humanidade. Sem hashtags excessivos." },
      { id: "content-calendar", name: "Calendário de Conteúdo", desc: "Planejamento mensal por plataforma", icon: Hash, prompt: "Crie um calendário de conteúdo de 30 dias para {CLIENTE} nas plataformas {PLATAFORMAS}. Inclua tema, formato, objetivo e melhor horário para cada post." },
      { id: "reels-script", name: "Roteiro de Reels", desc: "Scripts para vídeos curtos de 15-60s", icon: Camera, prompt: "Crie um roteiro de Reels de {DURACAO} segundos para {CLIENTE} sobre {ASSUNTO}. Inclua hook (3s), desenvolvimento e CTA. Tom: {TOM}." },
    ]
  },
  {
    category: "SEO & Performance",
    color: "green",
    skills: [
      { id: "meta-tags", name: "Meta Tags", desc: "Title e description otimizados para CTR", icon: Globe, prompt: "Crie title tag (max 60 chars) e meta description (max 160 chars) para a página '{PAGINA}' de {CLIENTE}. Palavra-chave principal: '{KEYWORD}'." },
      { id: "keyword-cluster", name: "Cluster de Keywords", desc: "Agrupamento semântico de palavras-chave", icon: TrendingUp, prompt: "Crie um cluster de palavras-chave para o tema '{TEMA}' de {CLIENTE}. Separe por intenção: informacional, navegacional e transacional." },
      { id: "faq-schema", name: "FAQ Schema", desc: "Perguntas e respostas para rich results", icon: MessageSquare, prompt: "Crie 8 perguntas e respostas (FAQ Schema) sobre '{TEMA}' para {CLIENTE}. Respostas diretas, max 100 palavras cada, otimizadas para featured snippets." },
      { id: "seo-audit-brief", name: "Brief de Auditoria SEO", desc: "Checklist de análise técnica e on-page", icon: BarChart2, prompt: "Crie um brief de auditoria SEO para {CLIENTE} ({URL}). Analise: velocidade, Core Web Vitals, estrutura de heading, internal linking e conteúdo duplicado." },
    ]
  },
  {
    category: "Copywriting",
    color: "violet",
    skills: [
      { id: "landing-page", name: "Landing Page", desc: "Copy completo para página de conversão", icon: Target, prompt: "Escreva o copy completo de uma landing page para {PRODUTO/SERVICO} de {CLIENTE}. Estrutura: hero, benefícios, prova social, FAQ e CTA. Framework AIDA." },
      { id: "ad-copy", name: "Copy de Anúncio", desc: "Textos para Google Ads, Meta Ads e LinkedIn", icon: Zap, prompt: "Crie 5 variações de copy para anúncio de {PRODUTO} de {CLIENTE} na plataforma {PLATAFORMA}. Inclua headline, descrição e CTA. Budget: {BUDGET}." },
      { id: "sales-email", name: "Email de Vendas", desc: "Sequência de follow-up para prospects", icon: Mail, prompt: "Crie uma sequência de 3 emails de vendas para {CLIENTE} oferecendo {PRODUTO/SERVICO}. Persona: {PERSONA}. Objetivo: agendar uma demo." },
      { id: "usp", name: "USP & Posicionamento", desc: "Proposta única de valor e diferencial", icon: Shield, prompt: "Defina a USP (Unique Selling Proposition) de {CLIENTE} baseado nas seguintes informações: {INFORMACOES}. Compare com concorrentes: {CONCORRENTES}." },
    ]
  },
  {
    category: "Design & Visual",
    color: "blue",
    skills: [
      { id: "visual-brief", name: "Brief Visual", desc: "Diretrizes completas para criação gráfica", icon: Palette, prompt: "Crie um brief visual para {TIPO_PECA} de {CLIENTE}. Inclua: conceito, paleta de cores (HEX), tipografia, referências, grid e especificações técnicas." },
      { id: "brand-voice", name: "Guia de Tom de Voz", desc: "Manual de linguagem e personalidade da marca", icon: Mic, prompt: "Crie um guia de tom de voz para {CLIENTE}. Defina: personalidade da marca, adjetivos que usa e evita, exemplos de textos aprovados e não-aprovados." },
      { id: "creative-concept", name: "Conceito Criativo", desc: "Ideias de campanha e conceitos visuais", icon: Sparkles, prompt: "Crie 3 conceitos criativos para a campanha '{CAMPANHA}' de {CLIENTE}. Cada conceito deve ter: nome, tagline, ideia central, referências visuais e execuções sugeridas." },
    ]
  },
  {
    category: "Analytics & Dados",
    color: "indigo",
    skills: [
      { id: "report-summary", name: "Resumo de Relatório", desc: "Síntese executiva de dados de performance", icon: BarChart2, prompt: "Crie um resumo executivo dos dados de performance de {CLIENTE}: {DADOS}. Destaque: o que funcionou, o que não funcionou e recomendações para o próximo período." },
      { id: "kpi-framework", name: "Framework de KPIs", desc: "Indicadores-chave por objetivo de negócio", icon: TrendingUp, prompt: "Defina um framework de KPIs para {CLIENTE} com objetivo de {OBJETIVO}. Organize por: awareness, consideração, conversão e retenção." },
      { id: "ab-test", name: "Plano de Teste A/B", desc: "Estrutura para testes de otimização", icon: Code2, prompt: "Crie um plano de teste A/B para {ELEMENTO} de {CLIENTE}. Inclua: hipótese, variante A e B, métrica de sucesso, tamanho de amostra e duração." },
    ]
  },
];

const COLOR_MAP: Record<string, { badge: string; card: string; icon: string }> = {
  amber: { badge: "text-amber-400 bg-amber-500/10 border-amber-500/20", card: "hover:border-amber-500/20", icon: "text-amber-400 bg-amber-500/10" },
  pink: { badge: "text-pink-400 bg-pink-500/10 border-pink-500/20", card: "hover:border-pink-500/20", icon: "text-pink-400 bg-pink-500/10" },
  green: { badge: "text-green-400 bg-green-500/10 border-green-500/20", card: "hover:border-green-500/20", icon: "text-green-400 bg-green-500/10" },
  violet: { badge: "text-violet-400 bg-violet-500/10 border-violet-500/20", card: "hover:border-violet-500/20", icon: "text-violet-400 bg-violet-500/10" },
  blue: { badge: "text-blue-400 bg-blue-500/10 border-blue-500/20", card: "hover:border-blue-500/20", icon: "text-blue-400 bg-blue-500/10" },
  indigo: { badge: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20", card: "hover:border-indigo-500/20", icon: "text-indigo-400 bg-indigo-500/10" },
};

function SkillCard({ skill, color, onUse }: {
  skill: typeof SKILLS_CATALOG[0]["skills"][0];
  color: string;
  onUse: (prompt: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const colors = COLOR_MAP[color];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(skill.prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white/3 border border-white/5 rounded-2xl p-4 transition-all group ${colors.card} hover:bg-white/4`}
    >
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${colors.icon}`}>
          <skill.icon className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">{skill.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{skill.desc}</p>
        </div>
      </div>

      {/* Prompt preview */}
      <div className="bg-white/3 rounded-xl p-3 mb-3 font-mono text-xs text-gray-500 line-clamp-2 leading-relaxed">
        {skill.prompt}
      </div>

      <div className="flex gap-2">
        <button onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-all">
          {copied ? <><Check className="w-3.5 h-3.5 text-emerald-400" /> Copiado!</> : <><Copy className="w-3.5 h-3.5" /> Copiar</>}
        </button>
        <button onClick={() => onUse(skill.prompt)}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs rounded-lg transition-all border ${colors.badge}`}>
          <Sparkles className="w-3.5 h-3.5" /> Usar no Terminal
        </button>
      </div>
    </motion.div>
  );
}

export default function SkillsPage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  useState(() => {
    const load = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;
      const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single();
      if (profile) setUser({ name: profile.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profile.role });
    };
    load();
  });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleUse = (prompt: string) => {
    router.push(`/squads?prompt=${encodeURIComponent(prompt)}`);
  };

  const totalSkills = SKILLS_CATALOG.reduce((sum, cat) => sum + cat.skills.length, 0);

  const filteredCatalog = SKILLS_CATALOG
    .filter((cat) => activeCategory === "all" || cat.category === activeCategory)
    .map((cat) => ({
      ...cat,
      skills: cat.skills.filter((s) => !search ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.desc.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((cat) => cat.skills.length > 0);

  return (
    <div className="flex h-screen bg-[#050505] overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar
          title="Skills Catalog"
          subtitle={`${totalSkills} skills prontos para usar no terminal`}
        />

        <main className="flex-1 overflow-y-auto p-8">
          {/* Busca e categorias */}
          <div className="space-y-4 mb-8">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar skills..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-gray-300 placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all" />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button onClick={() => setActiveCategory("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${activeCategory === "all" ? "bg-blue-600 text-white" : "bg-white/5 border border-white/10 text-gray-500 hover:text-gray-300"}`}>
                Todos ({totalSkills})
              </button>
              {SKILLS_CATALOG.map((cat) => (
                <button key={cat.category} onClick={() => setActiveCategory(cat.category)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${activeCategory === cat.category ? "bg-blue-600 text-white" : "bg-white/5 border border-white/10 text-gray-500 hover:text-gray-300"}`}>
                  {cat.category}
                </button>
              ))}
            </div>
          </div>

          {/* Cards por categoria */}
          <div className="space-y-10">
            {filteredCatalog.map((cat) => {
              const colors = COLOR_MAP[cat.color];
              return (
                <div key={cat.category}>
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`text-xs px-3 py-1 rounded-full border font-medium ${colors.badge}`}>
                      {cat.category}
                    </span>
                    <span className="text-xs text-gray-600">{cat.skills.length} skills</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {cat.skills.map((skill) => (
                      <SkillCard
                        key={skill.id}
                        skill={skill}
                        color={cat.color}
                        onUse={handleUse}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
