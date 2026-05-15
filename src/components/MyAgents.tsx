import { useState, useEffect } from "react";
import { Plus, Trash2, Save, X, Bot, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

interface Agent {
  id: string;
  name: string;
  role: string;
  system_prompt: string;
}

export function MyAgents() {
  const supabase = createClient();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  // Form state
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    setIsLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setIsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("agents")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setAgents(data);
    }
    setIsLoading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      alert("Você precisa estar logado!");
      setIsSaving(false);
      return;
    }

    const { error } = await supabase.from("agents").insert([
      {
        user_id: userData.user.id,
        name,
        role,
        system_prompt: systemPrompt,
      },
    ]);

    setIsSaving(false);
    
    if (error) {
      alert("Erro ao salvar agente: " + error.message);
    } else {
      setIsCreating(false);
      setName("");
      setRole("");
      setSystemPrompt("");
      fetchAgents();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja deletar este agente?")) return;
    
    const { error } = await supabase.from("agents").delete().eq("id", id);
    if (error) {
      alert("Erro ao deletar: " + error.message);
    } else {
      fetchAgents();
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-white overflow-hidden border border-gray-200 shadow-xl rounded-xl relative p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Meus Agentes</h2>
          <p className="text-gray-600">Gerencie seus agentes de inteligência artificial e edite seus prompts de sistema.</p>
        </div>
        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Agente
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto pr-2">
        {isCreating && (
          <form onSubmit={handleSave} className="bg-gray-50 border border-gray-200 rounded-xl p-6 mb-8 relative">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Criar Novo Agente</h3>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Agente</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Copywriter Master"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Papel (Role)</label>
                <input
                  required
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Ex: Especialista em SEO e Textos"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
            </div>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">System Prompt (Instruções Principais)</label>
              <textarea
                required
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                placeholder="Você é um copywriter sênior focado em conversão. Suas regras são..."
                rows={5}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              />
            </div>
            
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg font-medium transition-colors disabled:opacity-70"
              >
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Salvar Agente
              </button>
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <Loader2 className="w-8 h-8 animate-spin mb-2" />
            <p>Carregando agentes...</p>
          </div>
        ) : agents.length === 0 && !isCreating ? (
          <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-200 rounded-xl">
            <Bot className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">Nenhum agente criado ainda.</p>
            <p className="text-gray-400 text-sm mt-1">Clique em "Novo Agente" para começar.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((agent) => (
              <div key={agent.id} className="border border-gray-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all group bg-white relative">
                <button
                  onClick={() => handleDelete(agent.id)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Deletar Agente"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900">{agent.name}</h3>
                    <p className="text-xs font-medium text-blue-600">{agent.role}</p>
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600 line-clamp-3">
                  <span className="font-semibold text-gray-700 block mb-1">System Prompt:</span>
                  {agent.system_prompt}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
