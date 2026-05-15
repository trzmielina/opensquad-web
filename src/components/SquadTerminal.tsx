"use client";

import { useState, useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { createClient } from "@/utils/supabase/client";
import { motion } from "framer-motion";
import { Send, Bot, User, Loader2, Terminal, Download, Cpu } from "lucide-react";

export function SquadTerminal() {
  const supabase = createClient();
  const [input, setInput] = useState("");
  const [selectedModel, setSelectedModel] = useState("gemini-2.5-flash");
  
  const [squads, setSquads] = useState<any[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [isLoadingSquads, setIsLoadingSquads] = useState(true);

  useEffect(() => {
    fetchSquads();
  }, []);

  const fetchSquads = async () => {
    setIsLoadingSquads(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data, error } = await supabase
      .from("squads")
      .select(`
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
      `)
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
  
  const squadContext = activeSquad ? `
Tipo de Pipeline: ${activeSquad.pipeline_type}
Agentes no Squad (Ordem de Execução):
${activeSquad.squad_agents
  .sort((a: any, b: any) => a.execution_order - b.execution_order)
  .map((sa: any, i: number) => `
${i + 1}. ${sa.agents?.name || "Agente"} (${sa.agents?.role || "Indefinido"})
Instruções: ${sa.agents?.system_prompt || ""}
`).join('\\n')}
` : "Nenhum squad selecionado.";
  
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
    }
  });

  const isLoading = status === 'submitted' || status === 'streaming';

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    
    const currentValue = input;
    setInput("");
    
    try {
      sendMessage({ text: currentValue });
    } catch (err) {
      console.error("Erro ao enviar mensagem:", err);
    }
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleDownloadMarkdown = () => {
    if (messages.length === 0) return;

    let markdownContent = "# Histórico do Squad Terminal\n\n";
    
    messages.forEach((m) => {
      const roleName = m.role === "user" ? "👤 Você" : "🤖 Squad";
      let content = "";
      
      if (m.parts && Array.isArray(m.parts)) {
        content = m.parts
          .filter((p: any) => p.type === "text")
          .map((p: any) => p.text)
          .join("");
      } else {
        content = (m as any).content || "";
      }

      markdownContent += `### ${roleName}\n${content}\n\n---\n\n`;
    });

    const blob = new Blob([markdownContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `squad-chat-${new Date().toISOString().split("T")[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-white overflow-hidden border border-gray-200 shadow-xl rounded-xl relative">
      {/* Decorative header */}
      <div className="h-16 bg-gray-50 border-b border-gray-200 flex items-center px-4 justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-gray-500" />
            <span className="text-sm font-mono text-gray-700 font-bold tracking-wider">
              Terminal
            </span>
          </div>
          <div className="h-6 w-px bg-gray-300"></div>
          {isLoadingSquads ? (
            <div className="text-sm text-gray-400 font-mono">Carregando Squads...</div>
          ) : squads.length === 0 ? (
            <div className="text-sm text-gray-400 font-mono">Nenhum Squad criado.</div>
          ) : (
            <select
              value={selectedSquadId}
              onChange={(e) => setSelectedSquadId(e.target.value)}
              className="bg-white border border-gray-300 text-sm font-medium text-gray-700 rounded-lg outline-none cursor-pointer py-1.5 px-3 focus:ring-2 focus:ring-blue-500"
              disabled={isLoading}
            >
              {squads.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.squad_agents.length} Agentes)</option>
              ))}
            </select>
          )}
        </div>
        <div className="flex items-center gap-3">
          {messages.length > 0 && (
            <button
              onClick={handleDownloadMarkdown}
              className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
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
          <div className="h-full flex flex-col items-center justify-center text-gray-500 space-y-4">
            <Bot className="w-12 h-12 opacity-20" />
            <p className="text-sm font-mono text-center">
              Aguardando instruções.<br />Qual Squad devemos acionar?
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={m.id}
              className={`flex gap-4 ${
                m.role === "user" ? "flex-row-reverse" : "flex-row"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  m.role === "user"
                    ? "bg-blue-50 text-blue-700 border border-blue-200"
                    : "bg-purple-50 text-purple-700 border border-purple-200"
                }`}
              >
                {m.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-relaxed ${
                  m.role === "user"
                    ? "bg-blue-50/50 text-blue-900 border border-blue-100"
                    : "bg-white text-gray-800 border border-gray-200 font-mono whitespace-pre-wrap shadow-sm"
                }`}
              >
                {(m as any).content || (m.parts && m.parts.map((p: any, i: number) => p.type === "text" ? <span key={i}>{p.text}</span> : null))}
              </div>
            </motion.div>
          ))
        )}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4"
          >
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 border border-purple-200 flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl px-5 py-3 flex items-center gap-2 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse delay-75" />
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse delay-150" />
            </div>
          </motion.div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form
        onSubmit={onSubmit}
        className="p-4 bg-gray-50 border-t border-gray-200 relative"
      >
        <div className="relative flex items-center">
          <div className="flex items-center bg-white border border-gray-200 border-r-0 rounded-l-xl pl-3 pr-2 border-r-gray-100">
            <Cpu className="w-4 h-4 text-gray-400 mr-2" />
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer py-4"
              disabled={isLoading}
            >
              <option value="gemini-2.5-flash">Google Gemini (Flash)</option>
              <option value="gpt-4o">OpenAI (GPT-4o)</option>
              <option value="gpt-4o-mini">OpenAI (GPT-4o Mini)</option>
            </select>
          </div>
          <input
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit(e as unknown as React.FormEvent);
              }
            }}
            placeholder="Ex: 'Acionar o Squad de SEO para analisar o blog da GH'"
            className="w-full bg-white border border-gray-200 border-l-0 rounded-r-xl py-4 pl-2 pr-14 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 font-mono text-sm transition-all shadow-sm"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={(e) => onSubmit(e as unknown as React.FormEvent)}
            disabled={isLoading || !input || input.trim() === ""}
            className="absolute right-2 p-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
