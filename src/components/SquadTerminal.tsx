"use client";

import { useState, useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createClient } from "@/utils/supabase/client";
import { motion } from "framer-motion";
import { Send, Bot, User, Loader2, Terminal, Download, Cpu, Copy, Check, FileSpreadsheet, Paperclip, X, Table, FileText } from "lucide-react";

// ----------------------------------------------------
// Auxiliares para extração de partes de mensagens streamed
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
interface TableBlock { type: "table"; headers: string[]; rows: string[][]; raw: string; }
interface CodeBlock { type: "code"; language: string; code: string; raw: string; }
interface ImageBlock { type: "image"; url: string; alt: string; raw: string; }
interface TextBlock { type: "text"; content: string; }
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
      blocks.push({ type: "text", content: currentTextLines.join("\n") });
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
          if (tableBlock) blocks.push(tableBlock);
          else currentTextLines.push(...currentTableLines);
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
        lineBlocks.push({ type: "image", alt: alt || "Imagem", url: url, raw: raw });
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
    const isSeparator = (str: string) => str.replace(/[|:\s-]/g, "") === "";

    if (lines.length > 1 && !isSeparator(lines[1])) return null;

    const rows: string[][] = [];
    for (let i = 2; i < lines.length; i++) {
      if (lines[i].trim() !== "") rows.push(parseRow(lines[i]));
    }

    return { type: "table", headers, rows, raw: lines.join("\n") };
  } catch (err) {
    console.error("Error parsing table:", err);
    return null;
  }
}

// ----------------------------------------------------
// Componente de renderização do conteúdo da mensagem
// ----------------------------------------------------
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
                      <tr key={rIdx} className="border-b border-border-color last:border-0 hover:bg-foreground/2 transition-colors">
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
                  <button onClick={() => handleCopyCode(block.code, idx)} className="p-1 hover:bg-zinc-800 rounded transition-colors text-zinc-400 hover:text-zinc-200">
                    {copiedBlockIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button onClick={() => {
                    const ext = block.language === "typescript" || block.language === "tsx" ? "ts" : block.language === "javascript" ? "js" : block.language || "txt";
                    const blob = new Blob([block.code], { type: "text/plain;charset=utf-8" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url; a.download = `codigo-${idx}.${ext}`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
                  }} className="p-1 hover:bg-zinc-800 rounded transition-colors text-zinc-400 hover:text-zinc-200">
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
                <button onClick={() => {
                  const a = document.createElement("a"); a.href = block.url; a.download = `imagem-${idx}.png`; document.body.appendChild(a); a.click(); document.body.removeChild(a);
                }} className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-xl backdrop-blur-sm shadow-md transition-all">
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

// ----------------------------------------------------
// Terminal de Squad Integrado
// ----------------------------------------------------
export function SquadTerminal() {
  const supabase = createClient();
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  
  const [squads, setSquads] = useState<any[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [isLoadingSquads, setIsLoadingSquads] = useState(true);

  // Estados de anexo
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [parsedFileContent, setParsedFileContent] = useState("");
  const [attachedFileType, setAttachedFileType] = useState<"document" | "image" | null>(null);
  const [attachedFilePreviewUrl, setAttachedFilePreviewUrl] = useState<string | null>(null);
  const [attachedFileBase64, setAttachedFileBase64] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSquads();
  }, []);

  const fetchSquads = async () => {
    setIsLoadingSquads(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data, error } = await supabase
      .from("squads")
      .select(\`
        id,
        name,
        pipeline_type,
        squad_agents (
          execution_order,
          agents (
            id,
            name,
            role,
            system_prompt
          )
        )
      \`)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setSquads(data);
      if (data.length > 0) {
        setSelectedSquadId(data[0].id);
      }
    }
    setIsLoadingSquads(false);
  };

  const activeSquad = squads.find(s => s.id === selectedSquadId);
  
  const squadContext = activeSquad ? \`
Tipo de Pipeline: \${activeSquad.pipeline_type}
Agentes no Squad (Ordem de Execução):
\${activeSquad.squad_agents
  .sort((a: any, b: any) => a.execution_order - b.execution_order)
  .map((sa: any, i: number) => \`
\${i + 1}. \${sa.agents?.name || "Agente"} (\${sa.agents?.role || "Indefinido"})
Instruções: \${sa.agents?.system_prompt || ""}
\`).join('\\n')}
\` : "Nenhum squad selecionado.";
  
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/squad/run",
      body: {
        squadName: activeSquad?.name || "Motor Principal OpenSquad",
        squadContext,
        model: selectedModel,
      }
    }),
    onError: (e) => {
      console.error("Erro no chat:", e);
      alert("Ocorreu um erro: " + e.message);
    },
    maxSteps: 5,
  });

  const isLoading = status === 'submitted' || status === 'streaming';
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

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

        const response = await fetch("/api/utils/parse-attachment", { method: "POST", body: formData });
        if (!response.ok) throw new Error("Falha ao analisar arquivo.");
        const data = await response.json();
        if (data.error) throw new Error(data.error);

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
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !attachedFile) || isLoading || isParsingFile) return;
    
    const text = input;
    setInput("");
    
    let finalPrompt = text;
    if (attachedFileType === "document" && parsedFileContent) {
      finalPrompt = \`[Arquivo Anexo: \${attachedFile?.name}]\\n---\\nConteúdo Extraído:\\n\${parsedFileContent}\\n---\\n\\nInstrução:\\n\${text}\`;
    }

    const attachments = attachedFileBase64 && attachedFileType === "image" ? [
      { name: attachedFile?.name || "imagem.png", contentType: attachedFile?.type || "image/png", url: attachedFileBase64 }
    ] : undefined;

    try {
      sendMessage({ text: finalPrompt }, { experimental_attachments: attachments });
      clearAttachment();
    } catch (err) {
      console.error("Erro ao enviar mensagem:", err);
    }
  };

  const handleDownloadMarkdown = () => {
    if (messages.length === 0) return;
    let markdownContent = "# Histórico do Squad Terminal\\n\\n";
    messages.forEach((m) => {
      const roleName = m.role === "user" ? "👤 Você" : "🤖 Squad";
      const content = getMessageContent(m);
      markdownContent += \`### \${roleName}\\n\${content}\\n\\n---\\n\\n\`;
    });
    const blob = new Blob([markdownContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = \`squad-chat-\${new Date().toISOString().split("T")[0]}.md\`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-card overflow-hidden border border-border-color shadow-xl rounded-xl relative">
      {/* Header */}
      <div className="h-16 bg-foreground/5 border-b border-border-color flex items-center px-4 justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-muted" />
            <span className="text-sm font-mono text-foreground font-bold tracking-wider">Terminal</span>
          </div>
          <div className="h-6 w-px bg-border-color"></div>
          {isLoadingSquads ? (
            <div className="text-sm text-muted font-mono">Carregando Squads...</div>
          ) : squads.length === 0 ? (
            <div className="text-sm text-muted font-mono">Nenhum Squad criado.</div>
          ) : (
            <select
              value={selectedSquadId}
              onChange={(e) => setSelectedSquadId(e.target.value)}
              className="bg-background border border-border-color text-sm font-medium text-foreground rounded-lg outline-none cursor-pointer py-1.5 px-3 focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            >
              {squads.map(s => <option key={s.id} value={s.id}>{s.name} ({s.squad_agents.length} Agentes)</option>)}
            </select>
          )}
        </div>
        <div className="flex items-center gap-3">
          {messages.length > 0 && (
            <button
              onClick={handleDownloadMarkdown}
              className="p-1.5 text-muted hover:text-foreground hover:bg-foreground/5 rounded-md transition-colors"
              title="Baixar como Markdown"
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/50" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
            <div className="w-3 h-3 rounded-full bg-green-500/50" />
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted space-y-4">
            <Bot className="w-12 h-12 opacity-20" />
            <p className="text-sm font-mono text-center">Aguardando instruções.<br />Qual Squad devemos acionar?</p>
          </div>
        ) : (
          messages.map((m) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={m.id}
              className={\`flex gap-4 \${m.role === "user" ? "flex-row-reverse" : "flex-row"}\`}
            >
              <div className={\`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 \${
                m.role === "user" ? "bg-blue-500/10 border border-blue-500/20 text-blue-400" : "bg-violet-500/10 border border-violet-500/20 text-violet-400"
              }\`}>
                {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={\`max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-relaxed \${
                m.role === "user"
                  ? "bg-blue-500/10 border border-blue-500/20 text-blue-950 dark:text-blue-100"
                  : "bg-foreground/3 border border-border-color text-gray-900 dark:text-gray-100 shadow-sm"
              }\`}>
                {m.role === "assistant" ? (
                  <div className="space-y-3 w-full">
                    {m.toolInvocations && m.toolInvocations.length > 0 && (
                      <div className="flex flex-col gap-2 mb-2 w-full">
                        {m.toolInvocations.map((tool: any) => (
                          <div key={tool.toolCallId} className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 bg-foreground/5 border border-border-color rounded-lg text-foreground/70 w-full">
                            {tool.state !== "result" ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500 shrink-0" />
                                <span>Processando ferramenta: {tool.toolName} (aguarde até 15s...)</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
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
                          <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-blue-500/15 border border-blue-500/30 rounded-xl text-xs text-blue-800 dark:text-blue-300 w-fit">
                            <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span className="font-medium truncate max-w-[200px]">{attachmentName}</span>
                            <span className="text-[10px] opacity-80">(Conteúdo Indexado)</span>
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
            <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20 flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-foreground/3 border border-border-color rounded-2xl px-5 py-3 flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse delay-75" />
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse delay-150" />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={onSubmit} className="p-4 bg-foreground/5 border-t border-border-color relative">
        <div className="flex flex-col bg-background border border-border-color rounded-2xl focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all overflow-hidden shadow-sm">
          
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

          <div className="relative flex items-center w-full">
            <div className="flex items-center pl-3 pr-2 border-r border-border-color">
              <Cpu className="w-4 h-4 text-muted mr-2" />
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="bg-transparent text-sm font-medium text-foreground outline-none cursor-pointer py-4"
                disabled={isLoading}
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="gpt-4o">GPT-4o</option>
                <option value="gpt-4o-mini">GPT-4o Mini</option>
              </select>
            </div>
            
            {/* Paperclip upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading || isParsingFile}
              className="ml-3 p-2 text-muted hover:text-foreground hover:bg-foreground/5 rounded-xl transition-all relative shrink-0"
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
              placeholder="Ex: 'Acionar o Squad de SEO para analisar o blog da GH'"
              className="flex-1 bg-transparent border-none py-4 px-3 text-foreground placeholder-muted-foreground/60 focus:outline-none text-sm transition-all shadow-sm"
              disabled={isLoading || isParsingFile}
            />
            <button
              type="button"
              onClick={(e) => onSubmit(e as unknown as React.FormEvent)}
              disabled={isLoading || isParsingFile || (!input.trim() && !attachedFile)}
              className="mr-2 p-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
