"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send, Bot, User, Loader2, Terminal, Download, Cpu,
  Briefcase, Sparkles, BookOpen, X, ChevronDown, Copy, Check,
  Paperclip, FileText, Image, Table, FileSpreadsheet
} from "lucide-react";
import { GHSidebar, GHTopBar } from "@/components/GHLayout";
import { useSearchParams, useRouter } from "next/navigation";

const MODES = [
  { id: "geral", label: "🎯 Geral", description: "Modo completo sem especialização" },
  { id: "redator", label: "✍️ Redator", description: "Criação de conteúdo editorial" },
  { id: "seo", label: "🔍 SEO", description: "Otimização para buscadores e IA" },
  { id: "social", label: "📱 Social Media", description: "Posts, stories e reels" },
  { id: "copy", label: "📣 Copywriter", description: "Copy persuasivo e CTAs" },
  { id: "designer", label: "🎨 Designer", description: "Briefs visuais e referências" },
  { id: "analytics", label: "📊 Analytics", description: "Análise de dados e métricas" },
];

const MODELS = [
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", color: "text-blue-400" },
  { id: "gpt-4o", label: "GPT-4o", color: "text-green-400" },
  { id: "gpt-4o-mini", label: "GPT-4o Mini", color: "text-emerald-400" },
  { id: "claude-sonnet-4-5", label: "Claude Sonnet", color: "text-amber-400" },
];

interface Squad { id: string; name: string; mode: string; squad_agents: { execution_order: number; agents: { id: string; name: string; role: string; system_prompt: string } | null }[] }
interface Client { id: string; name: string; primary_color: string | null }
interface KnowledgeItem { type: string; title: string; content: string }

// ----------------------------------------------------
// Auxiliares para extração de partes de mensagens streamed (Vercel AI SDK)
// ----------------------------------------------------
const getMessageContent = (m: any): string => {
  if (m.parts && Array.isArray(m.parts)) {
    return m.parts
      .filter((p: any) => p.type === "text")
      .map((p: any) => p.text)
      .join("");
  }
  return m.content || "";
};

const getCleanUserContent = (text: string) => {
  if (text.startsWith("[Arquivo Anexo:")) {
    const parts = text.split("\n---\n\nInstrução:\n");
    if (parts.length > 1) {
      return {
        instruction: parts[1],
        attachmentName: text.match(/\[Arquivo Anexo:\s*([^\]]+)\]/)?.[1] || "Documento",
      };
    }
  }
  return { instruction: text, attachmentName: null };
};

// ----------------------------------------------------
// Parser customizado de markdown e tabelas
// ----------------------------------------------------
interface TableBlock {
  type: "table";
  headers: string[];
  rows: string[][];
  raw: string;
}

interface CodeBlock {
  type: "code";
  language: string;
  code: string;
  raw: string;
}

interface ImageBlock {
  type: "image";
  url: string;
  alt: string;
  raw: string;
}

interface TextBlock {
  type: "text";
  content: string;
}

type ContentBlock = TableBlock | CodeBlock | ImageBlock | TextBlock;

function parseMarkdownToBlocks(text: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const lines = text.split("\n");
  
  let currentTableLines: string[] = [];
  let isInsideCodeBlock = false;
  let codeBlockLines: string[] = [];
  let codeLanguage = "";
  let currentTextLines: string[] = [];

  const flushText = () => {
    if (currentTextLines.length > 0) {
      blocks.push({
        type: "text",
        content: currentTextLines.join("\n")
      });
      currentTextLines = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (isInsideCodeBlock) {
        isInsideCodeBlock = false;
        blocks.push({
          type: "code",
          language: codeLanguage,
          code: codeBlockLines.join("\n"),
          raw: "```" + codeLanguage + "\n" + codeBlockLines.join("\n") + "\n```"
        });
        codeBlockLines = [];
        codeLanguage = "";
      } else {
        flushText();
        isInsideCodeBlock = true;
        codeLanguage = trimmed.slice(3).trim();
      }
      continue;
    }

    if (isInsideCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushText();
      currentTableLines.push(line);
      continue;
    } else {
      if (currentTableLines.length > 0) {
        if (currentTableLines.length >= 2) {
          const tableBlock = parseTable(currentTableLines);
          if (tableBlock) {
            blocks.push(tableBlock);
          } else {
            currentTextLines.push(...currentTableLines);
          }
        } else {
          currentTextLines.push(...currentTableLines);
        }
        currentTableLines = [];
      }
    }

    const imgRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    let match;
    
    if (imgRegex.test(line)) {
      imgRegex.lastIndex = 0;
      flushText();
      
      let lineBlocks: ContentBlock[] = [];
      while ((match = imgRegex.exec(line)) !== null) {
        const [raw, alt, url] = match;
        lineBlocks.push({
          type: "image",
          alt: alt || "Imagem",
          url: url,
          raw: raw
        });
      }
      blocks.push(...lineBlocks);
      continue;
    }

    currentTextLines.push(line);
  }

  flushText();
  if (currentTableLines.length >= 2) {
    const tableBlock = parseTable(currentTableLines);
    if (tableBlock) blocks.push(tableBlock);
    else currentTextLines.push(...currentTableLines);
    flushText();
  } else if (currentTableLines.length > 0) {
    currentTextLines.push(...currentTableLines);
    flushText();
  }

  return blocks;
}

function parseTable(lines: string[]): TableBlock | null {
  try {
    const parseRow = (rowStr: string): string[] => {
      const cells = rowStr.split("|").map(c => c.trim());
      if (cells[0] === "") cells.shift();
      if (cells[cells.length - 1] === "") cells.pop();
      return cells;
    };

    const headers = parseRow(lines[0]);
    
    const isSeparator = (str: string): boolean => {
      const cleaned = str.replace(/[|:\s-]/g, "");
      return cleaned === "";
    };

    if (lines.length > 1 && !isSeparator(lines[1])) {
      return null;
    }

    const rows: string[][] = [];
    for (let i = 2; i < lines.length; i++) {
      if (lines[i].trim() !== "") {
        rows.push(parseRow(lines[i]));
      }
    }

    return {
      type: "table",
      headers,
      rows,
      raw: lines.join("\n")
    };
  } catch (err) {
    console.error("Error parsing table:", err);
    return null;
  }
}

function MessageContent({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);
  const [copiedBlockIndex, setCopiedBlockIndex] = useState<number | null>(null);

  const handleCopyAll = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedBlockIndex(idx);
    setTimeout(() => setCopiedBlockIndex(null), 2000);
  };

  const handleDownloadMessage = () => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resposta-squad-${new Date().toISOString().split("T")[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadTableAsCSV = (headers: string[], rows: string[][], filename: string = "tabela.csv") => {
    const csvContent = "\uFEFF" + [
      headers.map(h => `"${h.replace(/"/g, '""')}"`).join(";"),
      ...rows.map(row => row.map(cell => `"${(cell || "").replace(/"/g, '""')}"`).join(";"))
    ].join("\n");
    
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const blocks = parseMarkdownToBlocks(content);

  return (
    <div className="relative group/msg space-y-3">
      {/* Botões de Ação do Bloco (no canto superior direito ao hover) */}
      <div className="absolute -top-2 -right-2 flex items-center gap-1 opacity-0 group-hover/msg:opacity-100 bg-card border border-border-color rounded-xl p-1 shadow-lg transition-all z-10">
        <button
          onClick={handleCopyAll}
          className="p-1.5 hover:bg-foreground/5 rounded-lg transition-colors text-muted hover:text-foreground"
          title="Copiar tudo"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-muted" />}
        </button>
        <button
          onClick={handleDownloadMessage}
          className="p-1.5 hover:bg-foreground/5 rounded-lg transition-colors text-muted hover:text-foreground"
          title="Baixar trecho (.md)"
        >
          <Download className="w-3.5 h-3.5 text-muted" />
        </button>
      </div>

      {blocks.map((block, idx) => {
        if (block.type === "table") {
          return (
            <div key={idx} className="my-4 overflow-hidden rounded-xl border border-border-color bg-background/30 shadow-md">
              <div className="flex items-center justify-between px-4 py-2 bg-foreground/3 border-b border-border-color">
                <span className="text-[11px] font-semibold text-foreground/80 flex items-center gap-1.5 font-sans">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-500" /> Tabela de Dados
                </span>
                <button
                  onClick={() => downloadTableAsCSV(block.headers, block.rows, `tabela-${idx}.csv`)}
                  className="flex items-center gap-1 px-2.5 py-1 text-[10px] bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-lg border border-emerald-500/20 transition-all font-medium font-sans"
                >
                  <Download className="w-3 h-3" /> Baixar Planilha (.csv)
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs text-foreground/90 font-sans">
                  <thead>
                    <tr className="bg-foreground/5 border-b border-border-color">
                      {block.headers.map((h, i) => (
                        <th key={i} className="px-4 py-3 text-left font-semibold text-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="border-b border-border-color last:border-0 hover:bg-foreground/2 transition-colors"
                      >
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 whitespace-pre-wrap">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.type === "code") {
          return (
            <div key={idx} className="my-4 rounded-xl border border-border-color overflow-hidden bg-zinc-950 shadow-lg text-zinc-300">
              <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 border-b border-zinc-800 text-xs font-sans">
                <span className="font-mono text-zinc-400 uppercase">{block.language || "code"}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopyCode(block.code, idx)}
                    className="p-1 hover:bg-zinc-800 rounded transition-colors text-zinc-400 hover:text-zinc-200"
                    title="Copiar código"
                  >
                    {copiedBlockIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => {
                      const ext = block.language === "typescript" || block.language === "tsx" ? "ts" : block.language === "javascript" ? "js" : block.language || "txt";
                      const blob = new Blob([block.code], { type: "text/plain;charset=utf-8" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `codigo-${idx}.${ext}`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                    className="p-1 hover:bg-zinc-800 rounded transition-colors text-zinc-400 hover:text-zinc-200"
                    title="Baixar código"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <pre className="p-4 overflow-x-auto text-xs font-mono select-text leading-relaxed">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        if (block.type === "image") {
          return (
            <div key={idx} className="my-4 relative group/img max-w-md rounded-xl overflow-hidden border border-border-color shadow-md bg-background/30">
              <img src={block.url} alt={block.alt} className="w-full h-auto object-contain max-h-[300px]" />
              <div className="absolute top-2 right-2 opacity-0 group-hover/img:opacity-100 transition-opacity">
                <button
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = block.url;
                    a.download = `imagem-${idx}.png`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                  }}
                  className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-xl backdrop-blur-sm shadow-md transition-all"
                  title="Baixar imagem"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        }

        return (
          <div key={idx} className="text-sm leading-relaxed whitespace-pre-wrap py-1 font-sans">
            {block.content}
          </div>
        );
      })}
    </div>
  );
}

function SquadsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [user, setUser] = useState({ name: "Usuário", email: "", role: "member" });
  const [squads, setSquads] = useState<Squad[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState("");
  const [selectedClientId, setSelectedClientId] = useState(searchParams.get("clientId") || "");
  const [selectedMode, setSelectedMode] = useState(searchParams.get("mode") || "geral");
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  const [clientKnowledge, setClientKnowledge] = useState<KnowledgeItem[]>([]);
  const [clientSocialImports, setClientSocialImports] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [showModePanel, setShowModePanel] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Estados para gerenciamento de anexo
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parsedFileContent, setParsedFileContent] = useState("");
  const [attachedFileType, setAttachedFileType] = useState<"document" | "image" | null>(null);
  const [attachedFilePreviewUrl, setAttachedFilePreviewUrl] = useState<string | null>(null);
  const [attachedFileBase64, setAttachedFileBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAttachedFile(file);
    setIsParsingFile(true);
    setParsedFileContent("");
    setAttachedFileType(null);
    setAttachedFilePreviewUrl(null);
    setAttachedFileBase64(null);

    try {
      if (file.type.startsWith("image/")) {
        setAttachedFileType("image");
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachedFilePreviewUrl(reader.result as string);
          setAttachedFileBase64(reader.result as string);
          setIsParsingFile(false);
        };
        reader.readAsDataURL(file);
      } else {
        setAttachedFileType("document");
        const formData = new FormData();
        formData.append("file", file);

        const response = await fetch("/api/utils/parse-attachment", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error("Falha ao analisar arquivo.");
        }

        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }

        setParsedFileContent(data.content || "");
        setIsParsingFile(false);
      }
    } catch (err) {
      console.error("Erro ao processar anexo:", err);
      alert("Erro ao processar o arquivo anexado. Por favor, tente novamente.");
      clearAttachment();
    }
  };

  const clearAttachment = () => {
    setAttachedFile(null);
    setIsParsingFile(false);
    setParsedFileContent("");
    setAttachedFileType(null);
    setAttachedFilePreviewUrl(null);
    setAttachedFileBase64(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Carregar usuário, squads e clientes
  useEffect(() => {
    const loadAll = async () => {
      setIsLoadingData(true);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (!authUser) return;

      const [profileRes, squadsRes, clientsRes] = await Promise.all([
        supabase.from("profiles").select("full_name, role").eq("id", authUser.id).single(),
        supabase.from("squads").select(`id, name, mode, squad_agents(execution_order, agents(id, name, role, system_prompt))`).order("created_at", { ascending: false }),
        supabase.from("clients").select("id, name, primary_color").eq("status", "active").order("name"),
      ]);

      if (profileRes.data) setUser({ name: profileRes.data.full_name || authUser.email?.split("@")[0] || "Usuário", email: authUser.email || "", role: profileRes.data.role });
      if (squadsRes.data) {
        setSquads(squadsRes.data as unknown as Squad[]);
        if (squadsRes.data.length > 0 && !selectedSquadId) setSelectedSquadId(squadsRes.data[0].id);
      }
      if (clientsRes.data) setClients(clientsRes.data);
      setIsLoadingData(false);
    };
    loadAll();
  }, []);

  // Carregar knowledge e redes sociais do cliente selecionado
  useEffect(() => {
    if (!selectedClientId) {
      setClientKnowledge([]);
      setClientSocialImports([]);
      return;
    }
    const loadClientData = async () => {
      const [knowledgeRes, socialRes] = await Promise.all([
        supabase
          .from("client_knowledge")
          .select("type, title, content")
          .eq("client_id", selectedClientId),
        supabase
          .from("social_imports")
          .select("platform, raw_data, processed_at")
          .eq("client_id", selectedClientId)
          .order("processed_at", { ascending: false })
      ]);
      
      setClientKnowledge(knowledgeRes.data || []);
      setClientSocialImports(socialRes.data || []);
    };
    loadClientData();
  }, [selectedClientId]);

  // Construir contexto completo do squad + cliente
  const activeSquad = squads.find((s) => s.id === selectedSquadId);
  const activeClient = clients.find((c) => c.id === selectedClientId);
  const activeMode = MODES.find((m) => m.id === selectedMode);

  const buildContext = () => {
    let ctx = "";

    if (activeMode && activeMode.id !== "geral") {
      ctx += `MODO DE OPERAÇÃO: ${activeMode.label} — ${activeMode.description}\n\n`;
    }

    if (activeSquad) {
      ctx += `SQUAD ATIVO: ${activeSquad.name}\n`;
      ctx += `Pipeline: ${activeSquad.squad_agents.length} agentes\n`;
      const sortedAgents = [...activeSquad.squad_agents].sort((a, b) => a.execution_order - b.execution_order);
      sortedAgents.forEach((sa, i) => {
        if (sa.agents) {
          ctx += `\nAGENTE ${i + 1}: ${sa.agents.name} (${sa.agents.role})\nInstruções: ${sa.agents.system_prompt}\n`;
        }
      });
      ctx += "\n";
    }

    if (activeClient && clientKnowledge.length > 0) {
      ctx += `\n===== BASE DE CONHECIMENTO: ${activeClient.name} =====\n`;
      const groupedByType = clientKnowledge.reduce((acc, item) => {
        if (!acc[item.type]) acc[item.type] = [];
        acc[item.type].push(item);
        return acc;
      }, {} as Record<string, KnowledgeItem[]>);

      const typeLabels: Record<string, string> = {
        brandbook: "BRANDBOOK", voice: "TOM DE VOZ", style: "ESTILO CRIATIVO",
        competitor: "CONCORRENTES", audience: "PÚBLICO-ALVO", other: "OUTRAS INFORMAÇÕES"
      };

      Object.entries(groupedByType).forEach(([type, items]) => {
        ctx += `\n[${typeLabels[type] || type.toUpperCase()}]\n`;
        items.forEach((item) => {
          ctx += `${item.title}:\n${item.content}\n\n`;
        });
      });
    }

    if (activeClient && clientSocialImports.length > 0) {
      ctx += `\n===== POSTS DE REFERÊNCIA (REDES SOCIAIS DE ${activeClient.name.toUpperCase()}) =====\n`;
      ctx += `Use os posts de redes sociais abaixo como guias definitivos de tom de voz, estilo de quebras de linha, emojis e estrutura de copy para os novos conteúdos:\n\n`;

      const allSocialPosts = clientSocialImports.flatMap((imp) => {
        const posts = imp.raw_data?.posts || [];
        return posts.map((post: any) => ({
          ...post,
          platform: imp.platform,
          processedAt: imp.processed_at
        }));
      }).sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

      // Pegamos as 6 postagens mais recentes
      const recentPosts = allSocialPosts.slice(0, 6);

      recentPosts.forEach((post: any, index: number) => {
        ctx += `Post #${index + 1} (${post.platform.toUpperCase()} - ${new Date(post.date).toLocaleDateString("pt-BR")}):\n`;
        if (post.title && post.title !== "Post Importado") {
          ctx += `Título/Tema: ${post.title}\n`;
        }
        ctx += `Legenda/Texto:\n"""\n${post.caption}\n"""\n`;
        ctx += `Engajamento de referência: ${post.likes} curtidas, ${post.comments} comentários\n`;
        ctx += `--------------------------------------------------\n\n`;
      });
    }

    return ctx;
  };

  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/squad/run",
      body: {
        squadName: activeSquad?.name || "Motor Principal GH Squads",
        squadContext: buildContext(),
        model: selectedModel,
        clientName: activeClient?.name,
        mode: selectedMode,
      },
    }),
    onError: (e) => console.error("Erro no chat:", e),
    maxSteps: 5,
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachedFile) || isLoading || isParsingFile) return;

    const text = input;
    setInput("");

    let finalPrompt = text;
    if (attachedFileType === "document" && parsedFileContent) {
      finalPrompt = `[Arquivo Anexo: ${attachedFile?.name}]\n---\nConteúdo Extraído:\n${parsedFileContent}\n---\n\nInstrução:\n${text}`;
    }

    const attachments = attachedFileBase64 && attachedFileType === "image" ? [
      {
        name: attachedFile?.name || "imagem.png",
        contentType: attachedFile?.type || "image/png",
        url: attachedFileBase64,
      }
    ] : undefined;

    // Envia a mensagem usando as propriedades de useChat
    sendMessage({ text: finalPrompt }, { experimental_attachments: attachments });
    clearAttachment();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleDownload = () => {
    let md = `# Sessão GH Squads\n\n`;
    if (activeClient) md += `**Cliente:** ${activeClient.name}\n`;
    if (activeSquad) md += `**Squad:** ${activeSquad.name}\n`;
    md += `**Modo:** ${activeMode?.label}\n`;
    md += `**Data:** ${new Date().toLocaleString("pt-BR")}\n\n---\n\n`;
    messages.forEach((m) => {
      const role = m.role === "user" ? "👤 Usuário" : "🤖 Squad";
      const content = getMessageContent(m);
      md += `### ${role}\n${content}\n\n---\n\n`;
    });
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gh-squads-${new Date().toISOString().split("T")[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <GHSidebar user={user} onLogout={handleLogout} />

      <div className="flex-1 flex flex-col overflow-hidden">
        <GHTopBar title="Squad Terminal" subtitle="Execute com contexto de cliente e modo especializado" />

        <div className="flex-1 flex overflow-hidden">
          {/* Painel de configuração lateral */}
          <div className="w-64 border-r border-border-color bg-card flex flex-col overflow-y-auto shrink-0">
            <div className="p-4 space-y-4">
              {/* Seletor de Cliente */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted/80 font-semibold block mb-2">
                  <Briefcase className="w-3 h-3 inline mr-1" /> Cliente
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full bg-foreground/5 border border-border-color rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-blue-500/50 transition-all"
                >
                  <option value="">Sem cliente</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                {selectedClientId && (clientKnowledge.length > 0 || clientSocialImports.length > 0) && (
                  <div className="mt-2 space-y-1">
                    {clientKnowledge.length > 0 && (
                      <p className="text-xs text-emerald-500 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                        {clientKnowledge.length} itens de contexto
                      </p>
                    )}
                    {clientSocialImports.length > 0 && (
                      <p className="text-xs text-blue-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block animate-pulse" />
                        {clientSocialImports.flatMap(imp => imp.raw_data?.posts || []).length} posts de referência
                      </p>
                    )}
                  </div>
                )}
                {selectedClientId && clientKnowledge.length === 0 && clientSocialImports.length === 0 && !isLoadingData && (
                  <p className="text-xs text-amber-500/70 mt-1.5">Nenhum contexto carregado</p>
                )}
              </div>

              {/* Seletor de Squad */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted/80 font-semibold block mb-2">
                  <Sparkles className="w-3 h-3 inline mr-1" /> Squad
                </label>
                {isLoadingData ? (
                  <div className="h-10 bg-foreground/5 rounded-xl animate-pulse" />
                ) : squads.length === 0 ? (
                  <p className="text-xs text-muted/80 px-1">Nenhum squad criado.</p>
                ) : (
                  <select
                    value={selectedSquadId}
                    onChange={(e) => setSelectedSquadId(e.target.value)}
                    className="w-full bg-foreground/5 border border-border-color rounded-xl px-3 py-2.5 text-sm text-foreground/80 focus:outline-none focus:border-blue-500/50 transition-all"
                  >
                    {squads.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.squad_agents.length} agentes)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Modo de Operação */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted/80 font-semibold block mb-2">
                  <BookOpen className="w-3 h-3 inline mr-1" /> Modo
                </label>
                <div className="space-y-1">
                  {MODES.map((mode) => (
                    <button
                      key={mode.id}
                      onClick={() => setSelectedMode(mode.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                        selectedMode === mode.id
                          ? "bg-blue-500/10 border border-blue-500/20 text-blue-300"
                          : "text-muted hover:text-foreground/80 hover:bg-foreground/5 border border-transparent"
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modelo de IA */}
              <div>
                <label className="text-[10px] uppercase tracking-widest text-muted/80 font-semibold block mb-2">
                  <Cpu className="w-3 h-3 inline mr-1" /> Modelo
                </label>
                <div className="space-y-1">
                  {MODELS.map((model) => (
                    <button
                      key={model.id}
                      onClick={() => setSelectedModel(model.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${
                        selectedModel === model.id
                          ? "bg-foreground/10 border border-border-color text-foreground font-medium"
                          : "text-muted hover:text-foreground/80 hover:bg-foreground/5 border border-transparent"
                      }`}
                    >
                      <span className={model.color}>●</span> {model.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Terminal de chat */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Barra de status do contexto */}
            {(selectedClientId || selectedSquadId) && (
              <div className="flex items-center gap-3 px-5 py-2 bg-card border-b border-border-color text-xs text-muted">
                {activeClient && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400">
                    <Briefcase className="w-3 h-3" /> {activeClient.name}
                  </span>
                )}
                {activeSquad && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-violet-500/10 border border-violet-500/20 rounded-full text-violet-400">
                    <Sparkles className="w-3 h-3" /> {activeSquad.name}
                  </span>
                )}
                {activeMode && activeMode.id !== "geral" && (
                  <span className="flex items-center gap-1.5 px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full text-amber-400">
                    {activeMode.label}
                  </span>
                )}
                <span className="ml-auto text-muted/80">
                  {MODELS.find(m => m.id === selectedModel)?.label}
                </span>
                {messages.length > 0 && (
                  <button
                    onClick={handleDownload}
                    className="flex items-center gap-1 text-muted/80 hover:text-foreground/80 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Exportar
                  </button>
                )}
              </div>
            )}

            {/* Mensagens */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-foreground/3 border border-border-color flex items-center justify-center mb-4">
                    <Bot className="w-8 h-8 text-muted/60" />
                  </div>
                  <h3 className="text-foreground/70 font-medium mb-2">Terminal pronto</h3>
                  <p className="text-muted/80 text-sm max-w-sm">
                    {selectedClientId
                      ? `Contexto de "${activeClient?.name}" carregado. Digite sua instrução para o squad.`
                      : "Selecione um cliente para carregar o contexto e inicie uma sessão."}
                  </p>

                  {/* Quick starters */}
                  <div className="mt-8 grid grid-cols-1 gap-2 w-full max-w-md">
                    {[
                      "Crie um post para Instagram sobre nosso produto principal",
                      "Analise o tom de voz da marca e sugira melhorias",
                      "Escreva um email marketing para nossa base de leads",
                      "Crie um calendário de conteúdo para o próximo mês",
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setInput(suggestion)}
                        className="text-left px-4 py-2.5 bg-foreground/3 border border-border-color rounded-xl text-sm text-muted hover:text-foreground/80 hover:border-border-color transition-all"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((m) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={m.id}
                    className={`flex gap-4 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        m.role === "user"
                          ? "bg-blue-500/10 border border-blue-500/20 text-blue-400"
                          : "bg-violet-500/10 border border-violet-500/20 text-violet-400"
                      }`}
                    >
                      {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div
                      className={`max-w-[75%] rounded-2xl px-5 py-3.5 text-sm ${
                        m.role === "user"
                          ? "bg-blue-500/10 border border-blue-500/20 text-blue-950 dark:text-blue-100"
                          : "bg-foreground/3 border border-border-color text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      {m.role === "assistant" ? (
                        <div className="space-y-3">
                          {m.toolInvocations && m.toolInvocations.length > 0 && (
                            <div className="flex flex-col gap-2 mb-2">
                              {m.toolInvocations.map((tool: any) => (
                                <div key={tool.toolCallId} className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 bg-foreground/5 border border-border-color rounded-lg text-foreground/70">
                                  {tool.state !== "result" ? (
                                    <>
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                                      <span>Processando ferramenta: {tool.toolName} (aguarde...)</span>
                                    </>
                                  ) : (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                                      <span>Ferramenta {tool.toolName} concluída!</span>
                                    </>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                          {getMessageContent(m) && <MessageContent content={getMessageContent(m)} />}
                        </div>
                      ) : (
                        (() => {
                          const contentText = getMessageContent(m);
                          const { instruction, attachmentName } = getCleanUserContent(contentText);
                          return (
                            <div className="space-y-2">
                              {attachmentName && (
                                <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-500/15 border border-blue-500/30 rounded-xl text-xs text-blue-300 w-fit">
                                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                                  <span className="font-medium truncate max-w-[200px]">{attachmentName}</span>
                                  <span className="text-[10px] text-blue-400/80">(Conteúdo Indexado)</span>
                                </div>
                              )}
                              {m.experimental_attachments && m.experimental_attachments.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-2">
                                  {m.experimental_attachments.map((att: any, idx: number) => (
                                    <div key={idx} className="relative rounded-xl overflow-hidden border border-blue-500/25 max-w-[200px]">
                                      <img src={att.url} alt={att.name || "Imagem"} className="w-full h-auto max-h-[120px] object-cover" />
                                    </div>
                                  ))}
                                </div>
                              )}
                              <p className="leading-relaxed whitespace-pre-wrap">{instruction}</p>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  </motion.div>
                ))
              )}

              {isLoading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                  <div className="w-8 h-8 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="bg-foreground/3 border border-border-color rounded-2xl px-5 py-3.5 flex items-center gap-2">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.2 }}
                        className="w-2 h-2 rounded-full bg-violet-400"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={onSubmit} className="p-4 border-t border-border-color bg-card">
              <div className="flex flex-col bg-foreground/5 border border-border-color rounded-2xl focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all overflow-hidden">
                
                {/* Visual Preview Row if attachment is present */}
                {attachedFile && (
                  <div className="px-4 pt-3 pb-2 border-b border-border-color bg-foreground/3 flex items-center gap-3">
                    {isParsingFile ? (
                      <div className="flex items-center gap-2 text-xs text-muted py-1">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                        <span>Processando e indexando {attachedFile.name}...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2">
                          {attachedFileType === "image" ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden border border-border-color shrink-0">
                              <img src={attachedFilePreviewUrl || ""} alt="Preview" className="w-full h-full object-cover" />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                              {attachedFile.name.endsWith(".csv") || attachedFile.name.endsWith(".xlsx") || attachedFile.name.endsWith(".xls") ? (
                                <Table className="w-5 h-5" />
                              ) : (
                                <FileText className="w-5 h-5" />
                              )}
                            </div>
                          )}
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-foreground truncate max-w-[240px] md:max-w-md">{attachedFile.name}</span>
                            <span className="text-[10px] text-muted">
                              {(attachedFile.size / 1024).toFixed(1)} KB · {attachedFileType === "image" ? "Imagem" : "Documento"} pronto
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={clearAttachment}
                          className="p-1 hover:bg-foreground/10 text-muted hover:text-foreground rounded-lg transition-all"
                          title="Remover anexo"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Input row */}
                <div className="flex items-center w-full">
                  {/* Paperclip upload button */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading || isParsingFile}
                    className="ml-3 p-2 text-muted hover:text-foreground/80 hover:bg-foreground/5 rounded-xl transition-all relative shrink-0"
                    title="Anexar arquivo"
                  >
                    <Paperclip className="w-4 h-4" />
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.json,.md,image/*"
                    />
                  </button>

                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        onSubmit(e as unknown as React.FormEvent);
                      }
                    }}
                    placeholder={
                      selectedClientId
                        ? `Instrua o squad com contexto de ${activeClient?.name}...`
                        : "Digite sua instrução para o squad..."
                    }
                    className="flex-1 bg-transparent px-3 py-4 text-sm text-foreground placeholder-foreground/50 focus:outline-none"
                    disabled={isLoading || isParsingFile}
                  />

                  <button
                    type="submit"
                    disabled={isLoading || isParsingFile || (!input.trim() && !attachedFile)}
                    className="mr-2 p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-muted/60 text-center mt-2">
                Enter para enviar · Shift+Enter para nova linha · Suporta PDF, Excel, Word, Imagens e Texto
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SquadsPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="w-8 h-8 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    }>
      <SquadsContent />
    </Suspense>
  );
}
