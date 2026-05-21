"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Globe, Building2, Pencil, Trash2, Plus,
  BookOpen, Mic, Palette, Target, Clock, Save, X,
  ChevronDown, Loader2, Sparkles, ExternalLink, Users, Search,
  Share2, Calendar, Heart, MessageSquare, Link2, History, Send,
  File, FileText, UploadCloud, CheckCircle2, AlertCircle, FileSpreadsheet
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
  metadata?: any;
}

const TABS = [
  { id: "brandbook", label: "Brandbook", icon: BookOpen, description: "Diretrizes da marca" },
  { id: "voice", label: "Tom de Voz", icon: Mic, description: "Personalidade e linguagem" },
  { id: "style", label: "Estilo Criativo", icon: Palette, description: "Visual e referências" },
  { id: "competitor", label: "Concorrentes", icon: Target, description: "Análise competitiva" },
  { id: "audience", label: "Personas", icon: Users, description: "Público-alvo e perfis" },
  { id: "social", label: "Social", icon: Share2, description: "Integração de redes sociais" },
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

  let meta = null;
  if (item.type === "audience" && item.metadata) {
    if (typeof item.metadata === "object") {
      meta = item.metadata;
    } else {
      try {
        meta = JSON.parse(item.metadata);
      } catch (e) {
        console.error("Failed to parse metadata", e);
      }
    }
  }

  let metadata = null;
  if (item.metadata) {
    if (typeof item.metadata === "object") {
      metadata = item.metadata;
    } else {
      try {
        metadata = JSON.parse(item.metadata);
      } catch (e) {
        console.error("Failed to parse metadata", e);
      }
    }
  }

  const isFile = metadata?.sourceType === "file";
  const isLink = metadata?.sourceType === "link";

  if (item.type === "audience" && meta) {
    const isDecisor = meta.papel === "Decisor";
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-foreground/3 border border-border-color rounded-xl p-5 group flex flex-col justify-between hover:bg-foreground/5 hover:border-border-color transition-all duration-300"
      >
        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider mb-1.5 border ${
                isDecisor
                  ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                  : "bg-blue-500/10 text-blue-400 border-blue-500/20"
              }`}>
                {meta.papel || "Público"}
              </span>
              <h4 className="font-semibold text-white text-base leading-snug">{meta.cargo || item.title}</h4>
              <p className="text-xs text-muted mt-0.5">{meta.area || "Geral"}</p>
            </div>
            
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <button
                onClick={() => onEdit(item)}
                className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onDelete(item.id)}
                className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Segment & Subsegment Chips */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            <span className="text-[10px] bg-foreground/5 border border-border-color text-foreground/70 px-2 py-0.5 rounded-full">
              {meta.segmento || "N/A"}
            </span>
            {meta.subsegmento && meta.subsegmento !== "N/A" && (
              <span className="text-[10px] bg-violet-500/10 border border-violet-500/10 text-violet-300 px-2 py-0.5 rounded-full">
                {meta.subsegmento}
              </span>
            )}
            {meta.unidade_negocio && meta.unidade_negocio !== "N/A" && (
              <span className="text-[10px] bg-amber-500/10 border border-amber-500/10 text-amber-300 px-2 py-0.5 rounded-full">
                {meta.unidade_negocio}
              </span>
            )}
          </div>

          {/* Content sections */}
          <div className="space-y-3.5 my-3">
            {/* Dor T1 Sangrante */}
            {meta.dores?.t1 && meta.dores.t1 !== "N/A" && (
              <div className="bg-rose-500/5 border border-rose-500/10 rounded-lg p-3">
                <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wide block mb-1">🔥 Dor Sangrante (T1)</span>
                <p className="text-xs text-rose-200/90 leading-relaxed">{meta.dores.t1}</p>
              </div>
            )}

            {/* Extended Details */}
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-3.5 pt-2 border-t border-border-color mt-3"
              >
                {/* Dores Adicionais */}
                {meta.dores?.t2 && meta.dores.t2 !== "N/A" && (
                  <div>
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide block mb-0.5">⚠️ Dor Aguda (T2)</span>
                    <p className="text-xs text-foreground/80 leading-relaxed">{meta.dores.t2}</p>
                  </div>
                )}
                {meta.dores?.t3 && meta.dores.t3 !== "N/A" && (
                  <div>
                    <span className="text-[10px] font-bold text-yellow-500/80 uppercase tracking-wide block mb-0.5">💬 Dor Consciente (T3)</span>
                    <p className="text-xs text-foreground/70 leading-relaxed">{meta.dores.t3}</p>
                  </div>
                )}
                {meta.dores?.t4 && meta.dores.t4 !== "N/A" && (
                  <div>
                    <span className="text-[10px] font-bold text-blue-400/80 uppercase tracking-wide block mb-0.5">💡 Dor Inconsciente (T4)</span>
                    <p className="text-xs text-foreground/70 leading-relaxed">{meta.dores.t4}</p>
                  </div>
                )}

                {/* Objetivos */}
                {meta.objetivos && Object.values(meta.objetivos).some(v => v && v !== "N/A") && (
                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-3 space-y-2">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide block">🎯 Objetivos de Sucesso</span>
                    {meta.objetivos.t1 && meta.objetivos.t1 !== "N/A" && (
                      <p className="text-xs text-emerald-200/90 leading-relaxed"><strong className="text-[10px] text-emerald-400">1:</strong> {meta.objetivos.t1}</p>
                    )}
                    {meta.objetivos.t2 && meta.objetivos.t2 !== "N/A" && (
                      <p className="text-xs text-foreground/80 leading-relaxed"><strong className="text-[10px] text-foreground/70">2:</strong> {meta.objetivos.t2}</p>
                    )}
                    {meta.objetivos.t3 && meta.objetivos.t3 !== "N/A" && (
                      <p className="text-xs text-foreground/70 leading-relaxed"><strong className="text-[10px] text-muted">3:</strong> {meta.objetivos.t3}</p>
                    )}
                  </div>
                )}

                {/* Gatilho */}
                {meta.gatilho && meta.gatilho !== "N/A" && (
                  <div className="bg-foreground/5 border border-border-color rounded-lg p-2.5">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide block mb-0.5">⚡ Gatilho Chave</span>
                    <p className="text-xs text-indigo-200 leading-relaxed">{meta.gatilho}</p>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>

        <div>
          {/* Products & Toggle */}
          <div className="flex flex-col gap-3 mt-4 pt-3 border-t border-border-color">
            {meta.produtos && meta.produtos !== "N/A" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[9px] font-bold text-muted/80 uppercase tracking-wider">Produtos:</span>
                {meta.produtos.split("|").map((p: string) => (
                  <span key={p} className="text-[9px] bg-blue-500/10 text-blue-300 px-1.5 py-0.5 rounded border border-blue-500/20 font-medium">
                    {p.trim()}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between">
              <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
              >
                {expanded ? "Ocultar detalhes" : "Mapeamento completo"}
                <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
              </button>
              
              <span className="text-[10px] text-muted/80">
                {new Date(item.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-foreground/3 border border-border-color rounded-xl p-4 group flex flex-col justify-between"
    >
      <div>
        {isFile && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider mb-2 bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <File className="w-3 h-3" /> Documento Importado
          </span>
        )}
        {isLink && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider mb-2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Globe className="w-3 h-3" /> Link Importado
          </span>
        )}

        <div className="flex items-start justify-between gap-3 mb-3">
          <h4 className="font-medium text-white text-sm">{item.title}</h4>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <button
              onClick={() => onEdit(item)}
              className="p-1.5 text-muted hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="p-1.5 text-muted hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="text-sm text-foreground/70 leading-relaxed whitespace-pre-wrap break-words">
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
      </div>

      <div>
        {isLink && metadata.originalUrl && (
          <a
            href={metadata.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-1 mt-3 transition-colors"
          >
            <ExternalLink className="w-3 h-3" /> Ver site original
          </a>
        )}
        {isFile && (
          <div className="flex items-center gap-1.5 mt-3 text-[10px] text-muted bg-foreground/3 border border-border-color rounded-lg px-2.5 py-1.5">
            <File className="w-3.5 h-3.5 text-foreground/70 shrink-0" />
            <span className="truncate max-w-[200px] font-medium text-foreground/80">{metadata.fileName}</span>
            <span className="text-[9px] text-muted/80">({(metadata.fileSize / 1024).toFixed(1)} KB)</span>
          </div>
        )}

        <p className="text-[10px] text-muted/80 mt-3 pt-3 border-t border-border-color flex items-center justify-between">
          <span>{new Date(item.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}</span>
          {(isFile || isLink) && metadata.wordCount && (
            <span className="text-[9px] text-muted/60">{metadata.wordCount} palavras</span>
          )}
        </p>
      </div>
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
        className="bg-card border border-border-color rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between p-5 border-b border-border-color">
          <h2 className="text-base font-semibold text-white">
            {item ? "Editar" : "Adicionar"} — {tabLabel}
          </h2>
          <button onClick={onClose} className="p-1.5 text-muted hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-foreground/70 block mb-1.5">Título *</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Ex: ${type === "brandbook" ? "Missão e Valores" : type === "voice" ? "Tom Informal e Descontraído" : type === "audience" ? "Diretor Industrial (Decisor)" : "Referências Visuais"}`}
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-2.5 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-foreground/70">Conteúdo *</label>
              <span className="text-xs text-muted/80">{content.length} caracteres</span>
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
                  : type === "audience"
                  ? "Mapeamento completo da persona (Dores, objetivos, gatilhos, cargo, segmento...)"
                  : "Informações relevantes sobre o cliente..."
              }
              className="w-full bg-foreground/5 border border-border-color rounded-xl px-4 py-3 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all resize-none leading-relaxed"
            />
          </div>
        </div>

        <div className="flex gap-3 p-5 border-t border-border-color">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-sm transition-colors"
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

function KnowledgeImporter({
  type,
  clientId,
  onClose,
  onSaved,
}: {
  type: string;
  clientId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [activeMode, setActiveMode] = useState<"file" | "link">("file");
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const tabLabel = TABS.find((t) => t.id === type)?.label || type;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (file: File) => {
    setErrorMsg("");
    const lowerName = file.name.toLowerCase();
    const isSupported =
      lowerName.endsWith(".pdf") ||
      lowerName.endsWith(".xls") ||
      lowerName.endsWith(".xlsx") ||
      lowerName.endsWith(".docx");

    if (!isSupported) {
      setErrorMsg("Formato não suportado. Envie PDF, Excel (.xls, .xlsx) ou Word (.docx).");
      setSelectedFile(null);
    } else {
      setSelectedFile(file);
    }
  };

  const handleImport = async () => {
    if (activeMode === "file" && !selectedFile) return;
    if (activeMode === "link" && !url.trim()) return;

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const steps = activeMode === "file" 
      ? ["Lendo arquivo...", "Extraindo bytes...", "Analisando semântica do documento...", "Finalizando processamento..."]
      : ["Conectando ao site...", "Limpando código fonte...", "Extraindo conteúdo textual...", "Gravando dados..."];

    let currentStep = 0;
    setStatusText(steps[0]);

    const interval = setInterval(() => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        setStatusText(steps[currentStep]);
      }
    }, 1000);

    try {
      const formData = new FormData();
      formData.append("clientId", clientId);
      formData.append("type", type);

      if (activeMode === "file" && selectedFile) {
        formData.append("file", selectedFile);
      } else {
        formData.append("url", url.trim());
      }

      const response = await fetch("/api/clients/process-knowledge", {
        method: "POST",
        body: formData,
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.error || "Erro no processamento.");
      }

      clearInterval(interval);
      setSuccessMsg(resData.message || "Processamento concluído com sucesso!");
      
      setTimeout(() => {
        onSaved();
        onClose();
      }, 1500);

    } catch (err: any) {
      clearInterval(interval);
      setErrorMsg(err.message || "Erro desconhecido durante o processamento.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-card border border-border-color rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col relative"
      >
        <div className="absolute top-0 left-1/4 right-1/4 h-[1px] bg-gradient-to-r from-transparent via-blue-500/50 to-transparent pointer-events-none" />

        <div className="flex items-center justify-between p-5 border-b border-border-color">
          <div>
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              Importação Inteligente — {tabLabel}
            </h2>
            <p className="text-xs text-muted mt-0.5">Adicione documentos ou links para processar em texto.</p>
          </div>
          <button onClick={onClose} disabled={loading} className="p-1.5 text-muted hover:text-white transition-colors disabled:opacity-50">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!loading && (
          <div className="flex p-1 bg-foreground/3 border-b border-border-color gap-1">
            <button
              onClick={() => { setActiveMode("file"); setErrorMsg(""); }}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                activeMode === "file" ? "bg-foreground/5 text-white" : "text-muted hover:text-foreground/80"
              }`}
            >
              Anexar Arquivo (PDF, XLS, DOCX)
            </button>
            <button
              onClick={() => { setActiveMode("link"); setErrorMsg(""); }}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-all ${
                activeMode === "link" ? "bg-foreground/5 text-white" : "text-muted hover:text-foreground/80"
              }`}
            >
              Link Externo (URL)
            </button>
          </div>
        )}

        <div className="p-5 space-y-4 flex-1">
          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-xl flex items-center gap-2.5 text-xs animate-pulse">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-5 rounded-xl flex flex-col items-center justify-center text-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 animate-bounce" />
              <p className="text-sm font-semibold">{successMsg}</p>
            </div>
          )}

          {!successMsg && (
            <>
              {loading ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="relative w-48 h-28 bg-foreground/3 border border-border-color rounded-2xl overflow-hidden flex items-center justify-center">
                    <motion.div
                      animate={{ y: [0, 112, 0] }}
                      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                      className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent shadow-[0_0_12px_rgba(59,130,246,0.8)] z-10"
                    />
                    
                    {activeMode === "file" ? (
                      selectedFile?.name.endsWith(".pdf") ? (
                        <File className="w-10 h-10 text-rose-500/80 animate-pulse" />
                      ) : selectedFile?.name.endsWith(".docx") ? (
                        <FileText className="w-10 h-10 text-blue-500/80 animate-pulse" />
                      ) : (
                        <FileSpreadsheet className="w-10 h-10 text-emerald-500/80 animate-pulse" />
                      )
                    ) : (
                      <Globe className="w-10 h-10 text-blue-400/80 animate-pulse" />
                    )}
                  </div>
                  
                  <div>
                    <p className="text-sm font-medium text-white flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                      {statusText}
                    </p>
                    <p className="text-[10px] text-muted mt-1">Isso pode levar alguns segundos dependendo do tamanho.</p>
                  </div>
                </div>
              ) : (
                <>
                  {activeMode === "file" ? (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`border border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all duration-300 relative group cursor-pointer ${
                        dragOver
                          ? "border-blue-500 bg-blue-500/5"
                          : selectedFile
                          ? "border-border-color bg-foreground/3"
                          : "border-border-color hover:border-border-color bg-foreground/3 hover:bg-foreground/3"
                      }`}
                    >
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        accept=".pdf,.xls,.xlsx,.docx"
                        onChange={handleFileChange}
                      />
                      <label htmlFor="file-upload" className="cursor-pointer w-full h-full flex flex-col items-center">
                        {selectedFile ? (
                          <div className="flex flex-col items-center gap-3">
                            <div className="p-3 bg-foreground/5 rounded-2xl border border-border-color">
                              {selectedFile.name.endsWith(".pdf") ? (
                                <File className="w-8 h-8 text-rose-500" />
                              ) : selectedFile.name.endsWith(".docx") ? (
                                <FileText className="w-8 h-8 text-blue-500" />
                              ) : (
                                <FileSpreadsheet className="w-8 h-8 text-emerald-500" />
                              )}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-white max-w-[250px] truncate">{selectedFile.name}</p>
                              <p className="text-[10px] text-muted mt-0.5">({(selectedFile.size / 1024).toFixed(1)} KB)</p>
                            </div>
                            <span className="text-[10px] text-blue-400 hover:text-blue-300 font-medium underline mt-1">Alterar arquivo</span>
                          </div>
                        ) : (
                          <>
                            <div className="p-3 bg-foreground/5 rounded-2xl border border-border-color group-hover:scale-105 transition-transform duration-300 mb-4">
                              <UploadCloud className="w-6 h-6 text-foreground/70 group-hover:text-white transition-colors" />
                            </div>
                            <p className="text-xs font-semibold text-white mb-1">Arrastar e soltar arquivo</p>
                            <p className="text-[10px] text-muted max-w-[220px]">Suporta documentos PDF, Excel (.xls, .xlsx) ou Word (.docx)</p>
                            <span className="mt-4 px-3 py-1.5 bg-foreground/5 border border-border-color rounded-lg text-[10px] font-medium text-foreground/70 group-hover:bg-foreground/10 group-hover:text-white transition-all">
                              Selecionar no Computador
                            </span>
                          </>
                        )}
                      </label>
                    </div>
                  ) : (
                    <div className="space-y-4 py-4">
                      <div>
                        <label className="text-xs font-medium text-foreground/70 block mb-1.5">Endereço da Página Web (URL) *</label>
                        <div className="relative">
                          <Link2 className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                          <input
                            type="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://exemplo.com/diretrizes-da-marca"
                            className="w-full bg-foreground/5 border border-border-color rounded-xl pl-11 pr-4 py-3 text-xs text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all"
                          />
                        </div>
                        <p className="text-[10px] text-muted mt-1.5">Nosso robô extrairá todo o texto legível da página, removendo anúncios, menus e rodapés.</p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {!successMsg && !loading && (
          <div className="flex gap-3 p-5 border-t border-border-color">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-border-color text-foreground/70 hover:text-white rounded-xl text-xs font-medium transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleImport}
              disabled={activeMode === "file" ? !selectedFile : !url.trim()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Processar e Armazenar
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}

function KnowledgeTab({ clientId, type }: { clientId: string; type: string }) {
  const supabase = createClient();
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [showImporter, setShowImporter] = useState(false);
  const [editingItem, setEditingItem] = useState<KnowledgeItem | undefined>();
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);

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

  useEffect(() => {
    setSearchQuery("");
    setVisibleCount(12);
  }, [type]);

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este item?")) return;
    await supabase.from("client_knowledge").delete().eq("id", id);
    loadItems();
  };

  const handleEdit = (item: KnowledgeItem) => {
    setEditingItem(item);
    setShowEditor(true);
  };

  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    
    const titleMatch = item.title?.toLowerCase().includes(term) || false;
    const contentMatch = item.content?.toLowerCase().includes(term) || false;
    
    let metaMatch = false;
    if (item.metadata) {
      let meta = item.metadata;
      if (typeof meta === "string") {
        try { meta = JSON.parse(meta); } catch (e) {}
      }
      if (meta && typeof meta === "object") {
        metaMatch = 
          (meta.cargo?.toLowerCase().includes(term) || false) ||
          (meta.papel?.toLowerCase().includes(term) || false) ||
          (meta.segmento?.toLowerCase().includes(term) || false) ||
          (meta.subsegmento?.toLowerCase().includes(term) || false) ||
          (meta.area?.toLowerCase().includes(term) || false) ||
          (meta.produtos?.toLowerCase().includes(term) || false) ||
          (meta.dores?.t1?.toLowerCase().includes(term) || false) ||
          (meta.dores?.t2?.toLowerCase().includes(term) || false) ||
          (meta.dores?.t3?.toLowerCase().includes(term) || false) ||
          (meta.dores?.t4?.toLowerCase().includes(term) || false) ||
          (meta.objetivos?.t1?.toLowerCase().includes(term) || false) ||
          (meta.objetivos?.t2?.toLowerCase().includes(term) || false) ||
          (meta.objetivos?.t3?.toLowerCase().includes(term) || false) ||
          (meta.gatilho?.toLowerCase().includes(term) || false);
      }
    }
    
    return titleMatch || contentMatch || metaMatch;
  });

  const displayedItems = filteredItems.slice(0, visibleCount);

  return (
    <div>
      {/* Cabeçalho da aba com Busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-sm text-foreground/70">{tab?.description}</p>
          <p className="text-xs text-muted/80 mt-0.5">
            {filteredItems.length} {filteredItems.length === 1 ? "item" : "itens"} {searchQuery ? "encontrados" : "cadastrados"}
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          {type === "audience" && items.length > 0 && (
            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setVisibleCount(12); }}
                placeholder="Buscar por cargo, segmento, dor..."
                className="w-64 bg-foreground/5 border border-border-color rounded-xl pl-9 pr-8 py-2 text-xs text-foreground placeholder-gray-500 focus:outline-none focus:border-blue-500/50 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white text-[10px] font-medium"
                >
                  Limpar
                </button>
              )}
            </div>
          )}
          
          <button
            onClick={() => setShowImporter(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 hover:border-blue-500/30 text-blue-400 hover:text-blue-300 text-xs font-semibold rounded-xl transition-all"
          >
            <Link2 className="w-3.5 h-3.5" /> Importar Arquivo/Link
          </button>
          
          <button
            onClick={() => { setEditingItem(undefined); setShowEditor(true); }}
            className="flex items-center gap-2 px-4 py-2 bg-foreground/5 hover:bg-foreground/10 border border-border-color text-foreground/80 hover:text-white text-xs font-semibold rounded-xl transition-all"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar Manual
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => <div key={i} className="h-32 bg-foreground/3 rounded-xl animate-pulse" />)}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-border-color rounded-2xl">
          {tab && <tab.icon className="w-8 h-8 text-muted/60 mb-3" />}
          <p className="text-muted text-sm mb-2">
            {searchQuery ? "Nenhuma persona encontrada para a sua busca" : `Nenhum conteúdo de ${tab?.label} cadastrado`}
          </p>
          <p className="text-muted/60 text-xs mb-5 max-w-xs">
            {searchQuery 
              ? "Tente buscar usando termos mais gerais ou limpe a busca atual."
              : `Adicione informações de ${tab?.description?.toLowerCase()} para que os squads utilizem como contexto`
            }
          </p>
          {!searchQuery && (
            <div className="flex gap-3">
              <button
                onClick={() => { setEditingItem(undefined); setShowEditor(true); }}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Manual
              </button>
              <button
                onClick={() => setShowImporter(true)}
                className="flex items-center gap-2 px-4 py-2 bg-foreground/5 hover:bg-foreground/10 border border-border-color text-foreground/80 hover:text-white text-xs font-semibold rounded-xl transition-all"
              >
                <Link2 className="w-3.5 h-3.5" /> Importar Arquivo/Link
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {displayedItems.map((item) => (
            <KnowledgeCard
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {filteredItems.length > visibleCount && (
        <div className="flex justify-center mt-8">
          <button
            onClick={() => setVisibleCount((prev) => prev + 12)}
            className="px-6 py-2.5 bg-foreground/5 hover:bg-foreground/10 border border-border-color text-foreground/80 hover:text-white text-xs font-semibold rounded-xl transition-all shadow-lg hover:shadow-blue-500/5"
          >
            Carregar mais personas (+12)
          </button>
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

      {showImporter && (
        <KnowledgeImporter
          type={type}
          clientId={clientId}
          onClose={() => setShowImporter(false)}
          onSaved={loadItems}
        />
      )}
    </div>
  );
}

function TikTokIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.89-.74-3.94-1.78-.22-.22-.41-.47-.59-.73v7.02c0 3.74-3.13 7.43-7.29 7.26-4.03-.18-7.26-3.89-6.72-7.82.37-2.67 2.54-4.99 5.29-5.18v4.07c-1.24.16-2.45 1.29-2.43 2.61.02 1.48 1.45 2.75 2.92 2.52 1.25-.2 2.08-1.36 2.05-2.61V.02z" />
    </svg>
  );
}

function LinkedinIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
    </svg>
  );
}

function SocialTab({ clientId }: { clientId: string }) {
  const supabase = createClient();
  const [imports, setImports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<"linkedin" | "instagram" | "tiktok">("instagram");
  const [profileUrl, setProfileUrl] = useState("");
  const [feedFilter, setFeedFilter] = useState<"all" | "linkedin" | "instagram" | "tiktok">("all");
  const [profileMap, setProfileMap] = useState<Record<string, string>>({});
  
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadImports = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");

    // 1. Carregar perfis para o mapeamento de nomes de forma segura
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, full_name");
      
    if (profilesData) {
      const map: Record<string, string> = {};
      profilesData.forEach(p => {
        map[p.id] = p.full_name || "";
      });
      setProfileMap(map);
    }

    // 2. Carregar as importações sociais
    const { data, error } = await supabase
      .from("social_imports")
      .select("*")
      .eq("client_id", clientId)
      .order("processed_at", { ascending: false });

    if (error) {
      console.error("Error loading social imports:", error);
      setErrorMsg("Erro ao carregar dados de integração.");
    } else {
      setImports(data || []);
    }
    setLoading(false);
  }, [supabase, clientId]);

  useEffect(() => {
    loadImports();
  }, [loadImports]);

  const handleSync = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileUrl.trim()) return;

    setSyncing(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const response = await fetch("/api/social/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientId,
          platform: selectedPlatform,
          url: profileUrl.trim(),
          contentType: "posts"
        }),
      });

      const resData = await response.json();

      if (!response.ok) {
        throw new Error(resData.error || "Erro ao importar dados de redes sociais.");
      }

      setSuccessMsg(resData.message || `Sincronização com ${selectedPlatform} concluída!`);
      setProfileUrl("");
      loadImports();
    } catch (err: any) {
      setErrorMsg(err.message || "Falha na sincronização.");
    } finally {
      setSyncing(false);
    }
  };

  const handleDelete = async (importId: string) => {
    if (!confirm("Tem certeza que deseja excluir esta sincronização? Os posts de referência não serão mais enviados para o terminal dos squads.")) return;
    
    try {
      const { error } = await supabase.from("social_imports").delete().eq("id", importId);
      if (error) throw error;
      setSuccessMsg("Sincronização removida com sucesso.");
      loadImports();
    } catch (err: any) {
      setErrorMsg(err.message || "Erro ao excluir sincronização.");
    }
  };

  // Agrega todas as postagens importadas de todas as execuções
  const allPosts = imports
    .flatMap((imp) => {
      const posts = imp.raw_data?.posts || [];
      return posts.map((post: any) => ({
        ...post,
        platform: imp.platform,
        importId: imp.id,
        processedAt: imp.processed_at
      }));
    })
    .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Filtra as postagens para exibição
  const filteredPosts = allPosts.filter(post => feedFilter === "all" || post.platform === feedFilter);

  return (
    <div className="space-y-10">
      {/* Mensagens de Feedback */}
      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3 text-sm">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl flex items-center gap-3 text-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Grid Principal: Formulário / Plataformas + Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Lado Esquerdo: Seletor de Redes e Input de URL */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-foreground/3 border border-border-color rounded-2xl p-6 space-y-6">
            <div>
              <h3 className="text-base font-semibold text-white mb-1">Nova Sincronização</h3>
              <p className="text-xs text-muted">Selecione o canal corporativo e insira a URL do perfil do cliente para importar o feed.</p>
            </div>

            {/* Plataformas */}
            <div className="grid grid-cols-3 gap-4">
              {/* LinkedIn */}
              <button
                type="button"
                onClick={() => setSelectedPlatform("linkedin")}
                className={`relative flex flex-col items-center justify-center p-5 rounded-xl border text-center transition-all duration-300 ${
                  selectedPlatform === "linkedin"
                    ? "bg-[#0077b5]/10 border-[#0077b5] text-white shadow-[0_0_15px_rgba(0,119,181,0.15)]"
                    : "bg-foreground/3 border-border-color text-foreground/70 hover:bg-foreground/5 hover:border-border-color"
                }`}
              >
                <div className={`p-2.5 rounded-lg mb-2.5 ${selectedPlatform === "linkedin" ? "bg-[#0077b5] text-white" : "bg-foreground/5 text-foreground/70"}`}>
                  <LinkedinIcon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold">LinkedIn</span>
                <span className="text-[10px] text-muted/80 mt-1">Posts corporativos</span>
              </button>

              {/* Instagram */}
              <button
                type="button"
                onClick={() => setSelectedPlatform("instagram")}
                className={`relative flex flex-col items-center justify-center p-5 rounded-xl border text-center transition-all duration-300 ${
                  selectedPlatform === "instagram"
                    ? "bg-rose-500/10 border-rose-500 text-white shadow-[0_0_15px_rgba(244,63,94,0.15)]"
                    : "bg-foreground/3 border-border-color text-foreground/70 hover:bg-foreground/5 hover:border-border-color"
                }`}
              >
                <div className={`p-2.5 rounded-lg mb-2.5 ${selectedPlatform === "instagram" ? "bg-gradient-to-tr from-amber-500 to-rose-500 text-white" : "bg-foreground/5 text-foreground/70"}`}>
                  <InstagramIcon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold">Instagram</span>
                <span className="text-[10px] text-muted/80 mt-1">Imagens e legendas</span>
              </button>

              {/* TikTok */}
              <button
                type="button"
                onClick={() => setSelectedPlatform("tiktok")}
                className={`relative flex flex-col items-center justify-center p-5 rounded-xl border text-center transition-all duration-300 ${
                  selectedPlatform === "tiktok"
                    ? "bg-cyan-500/10 border-cyan-500 text-white shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                    : "bg-foreground/3 border-border-color text-foreground/70 hover:bg-foreground/5 hover:border-border-color"
                }`}
              >
                <div className={`p-2.5 rounded-lg mb-2.5 ${selectedPlatform === "tiktok" ? "bg-zinc-800 text-white" : "bg-foreground/5 text-foreground/70"}`}>
                  <TikTokIcon className="w-5 h-5 text-cyan-400" />
                </div>
                <span className="text-xs font-semibold">TikTok</span>
                <span className="text-[10px] text-muted/80 mt-1">Vídeos curtos e trends</span>
              </button>
            </div>

            {/* Input URL */}
            <form onSubmit={handleSync} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-foreground/70 block mb-1.5">URL do Perfil / Canal *</label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    required
                    value={profileUrl}
                    onChange={(e) => setProfileUrl(e.target.value)}
                    placeholder={
                      selectedPlatform === "linkedin"
                        ? "https://linkedin.com/company/nome-da-empresa"
                        : selectedPlatform === "instagram"
                        ? "https://instagram.com/nome_do_perfil"
                        : "https://tiktok.com/@nome_do_usuario"
                    }
                    className="w-full bg-foreground/5 border border-border-color rounded-xl pl-11 pr-4 py-3 text-sm text-foreground placeholder-gray-600 focus:outline-none focus:border-blue-500/50 transition-all"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={syncing || !profileUrl}
                  className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_4px_20px_rgba(59,130,246,0.15)]"
                >
                  {syncing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Importando e Analisando...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Iniciar Sincronização
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Lado Direito: Histórico de Sincronizações */}
        <div className="xl:col-span-1">
          <div className="bg-foreground/3 border border-border-color rounded-2xl p-6 h-full flex flex-col">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-white mb-1">Histórico</h3>
              <p className="text-xs text-muted">Últimas importações para esta conta.</p>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[300px] xl:max-h-none space-y-4">
              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-6 h-6 text-muted/60 animate-spin" />
                </div>
              ) : imports.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-12 border border-dashed border-border-color rounded-xl">
                  <History className="w-6 h-6 text-muted/60 mb-2" />
                  <p className="text-xs text-muted/80">Nenhuma sincronização realizada.</p>
                </div>
              ) : (
                imports.map((imp) => {
                  const importedByName = profileMap[imp.imported_by] || "Consultor GH";
                  const postCount = imp.raw_data?.posts?.length || 0;
                  
                  return (
                    <div key={imp.id} className="p-3.5 bg-foreground/3 border border-border-color rounded-xl flex items-center justify-between gap-3 hover:bg-foreground/5 transition-all">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          imp.platform === "linkedin"
                            ? "bg-[#0077b5]/10 text-[#0077b5]"
                            : imp.platform === "instagram"
                            ? "bg-rose-500/10 text-rose-500"
                            : "bg-cyan-500/10 text-cyan-400"
                        }`}>
                          {imp.platform === "linkedin" ? (
                            <LinkedinIcon className="w-4 h-4" />
                          ) : imp.platform === "instagram" ? (
                            <InstagramIcon className="w-4 h-4" />
                          ) : (
                            <TikTokIcon className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-white uppercase">{imp.platform}</span>
                            <span className="text-[10px] bg-foreground/5 text-foreground/70 px-1.5 py-0.2 rounded-full">
                              {postCount} posts
                            </span>
                          </div>
                          <p className="text-[10px] text-muted mt-0.5">
                            Por {importedByName} em {new Date(imp.processed_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDelete(imp.id)}
                        className="p-1.5 text-muted/80 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Grid Inferior: Visualização do Feed Integrado */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-color pb-4">
          <div>
            <h3 className="text-base font-semibold text-white mb-1">Visualizador de Feed Acumulado</h3>
            <p className="text-xs text-muted">Estas postagens servem como tom de voz e estrutura criativa para os squads.</p>
          </div>

          {/* Filtros de Visualização */}
          <div className="flex items-center gap-1.5 bg-foreground/3 border border-border-color p-1 rounded-xl shrink-0">
            <button
              onClick={() => setFeedFilter("all")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                feedFilter === "all" ? "bg-foreground/10 text-white" : "text-muted hover:text-foreground/80"
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setFeedFilter("linkedin")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                feedFilter === "linkedin" ? "bg-[#0077b5]/20 text-[#0077b5] font-bold" : "text-muted hover:text-foreground/80"
              }`}
            >
              LinkedIn
            </button>
            <button
              onClick={() => setFeedFilter("instagram")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                feedFilter === "instagram" ? "bg-rose-500/20 text-rose-400 font-bold" : "text-muted hover:text-foreground/80"
              }`}
            >
              Instagram
            </button>
            <button
              onClick={() => setFeedFilter("tiktok")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                feedFilter === "tiktok" ? "bg-cyan-500/20 text-cyan-400 font-bold" : "text-muted hover:text-foreground/80"
              }`}
            >
              TikTok
            </button>
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 border border-dashed border-border-color rounded-2xl">
            <Share2 className="w-8 h-8 text-muted/60 mb-3" />
            <p className="text-muted text-sm mb-1">Nenhum post disponível para exibição.</p>
            <p className="text-muted/60 text-xs max-w-xs">Sincronize uma das redes sociais do cliente acima para começar a preencher o feed de referências.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPosts.map((post: any, idx: number) => {
              const isLinkedin = post.platform === "linkedin";
              const isInstagram = post.platform === "instagram";
              
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`bg-[#0b0b0b]/60 border rounded-2xl flex flex-col justify-between overflow-hidden group hover:bg-[#0e0e0e]/80 transition-all duration-300 ${
                    isLinkedin
                      ? "border-[#0077b5]/15 focus-within:border-[#0077b5]/30 hover:border-[#0077b5]/20"
                      : isInstagram
                      ? "border-rose-500/15 focus-within:border-rose-500/30 hover:border-rose-500/20"
                      : "border-cyan-500/15 focus-within:border-cyan-500/30 hover:border-cyan-500/20"
                  }`}
                >
                  <div>
                    {/* Header do Post */}
                    <div className="p-4 border-b border-border-color flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${
                          isLinkedin ? "bg-[#0077b5]/10 text-[#0077b5]" : isInstagram ? "bg-rose-500/10 text-rose-400" : "bg-cyan-500/10 text-cyan-400"
                        }`}>
                          {isLinkedin ? (
                            <LinkedinIcon className="w-3.5 h-3.5" />
                          ) : isInstagram ? (
                            <InstagramIcon className="w-3.5 h-3.5" />
                          ) : (
                            <TikTokIcon className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
                          {post.platform}
                        </span>
                      </div>
                      
                      <span className="text-[10px] text-muted/80">
                        {new Date(post.date).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                      </span>
                    </div>

                    {/* Imagem do Post (se houver) */}
                    {post.imageUrl && (
                      <div className="aspect-video w-full bg-zinc-900 overflow-hidden border-b border-border-color relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.imageUrl}
                          alt="Feed visual preview"
                          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                    )}

                    {/* Conteúdo */}
                    <div className="p-4">
                      {post.title && post.title !== "Post Importado" && (
                        <h4 className="text-xs font-semibold text-white mb-2 leading-snug">{post.title}</h4>
                      )}
                      <p className="text-xs text-foreground/70 leading-relaxed whitespace-pre-wrap line-clamp-6 group-hover:line-clamp-none transition-all duration-300">
                        {post.caption}
                      </p>
                    </div>
                  </div>

                  {/* Rodapé: Estatísticas de Engajamento */}
                  <div className="p-4 pt-0 border-t border-transparent flex items-center justify-between">
                    <div className="flex items-center gap-3 text-[10px] font-medium text-muted">
                      <span className="flex items-center gap-1">
                        <Heart className="w-3.5 h-3.5 text-rose-500/80 fill-rose-500/10" />
                        {post.likes.toLocaleString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5 text-blue-500/80" />
                        {post.comments.toLocaleString()}
                      </span>
                    </div>

                    {post.url && (
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-muted/80 hover:text-white flex items-center gap-1 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Ver post
                      </a>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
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
    <div className="flex h-screen bg-background overflow-hidden">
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
            <div className="flex flex-col items-center justify-center h-64 text-muted">
              <p>Cliente não encontrado</p>
              <button onClick={() => router.push("/clientes")} className="mt-3 text-blue-400 text-sm">← Voltar</button>
            </div>
          ) : (
            <>
              {/* Header do cliente */}
              <div className="px-8 pt-6 pb-0 border-b border-border-color">
                <button
                  onClick={() => router.push("/clientes")}
                  className="flex items-center gap-2 text-sm text-muted hover:text-foreground/80 mb-5 transition-colors"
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
                    <div className="flex items-center gap-4 text-sm text-muted">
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
                          : "text-muted border-transparent hover:text-foreground/80 hover:border-border-color"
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
                    {activeTab === "social" ? (
                      <SocialTab clientId={clientId} />
                    ) : (
                      <KnowledgeTab clientId={clientId} type={activeTab} />
                    )}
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
