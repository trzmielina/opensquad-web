import { useState, useEffect } from "react";
import { Users, Save, Loader2, Bot, Plus, Check, ChevronRight } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

interface Agent {
  id: string;
  name: string;
  role: string;
}

export function CreateSquad() {
  const supabase = createClient();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Squad Form
  const [squadName, setSquadName] = useState("");
  const [pipelineType, setPipelineType] = useState("sequential");
  const [selectedAgents, setSelectedAgents] = useState<Agent[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    setIsLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return;

    const { data, error } = await supabase
      .from("agents")
      .select("id, name, role")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setAgents(data);
    }
    setIsLoading(false);
  };

  const toggleAgentSelection = (agent: Agent) => {
    if (selectedAgents.some(a => a.id === agent.id)) {
      setSelectedAgents(selectedAgents.filter(a => a.id !== agent.id));
    } else {
      setSelectedAgents([...selectedAgents, agent]);
    }
  };

  const handleCreateSquad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAgents.length === 0) {
      alert("Selecione pelo menos um agente para o Squad!");
      return;
    }

    setIsSaving(true);
    setSuccess(false);
    
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      alert("Erro de autenticação!");
      setIsSaving(false);
      return;
    }

    // 1. Criar o Squad
    const { data: squadData, error: squadError } = await supabase
      .from("squads")
      .insert([
        {
          user_id: userData.user.id,
          name: squadName,
          pipeline_type: pipelineType,
        },
      ])
      .select()
      .single();

    if (squadError || !squadData) {
      alert("Erro ao criar Squad: " + squadError?.message);
      setIsSaving(false);
      return;
    }

    // 2. Vincular os agentes selecionados na ordem em que foram clicados
    const squadAgentsToInsert = selectedAgents.map((agent, index) => ({
      squad_id: squadData.id,
      agent_id: agent.id,
      execution_order: index + 1, // 1, 2, 3...
    }));

    const { error: linkError } = await supabase
      .from("squad_agents")
      .insert(squadAgentsToInsert);

    setIsSaving(false);

    if (linkError) {
      alert("Erro ao vincular agentes: " + linkError.message);
    } else {
      setSuccess(true);
      setSquadName("");
      setSelectedAgents([]);
      setPipelineType("sequential");
      setTimeout(() => setSuccess(false), 5000);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full bg-white overflow-hidden border border-gray-200 shadow-xl rounded-xl relative p-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Criar Novo Squad</h2>
          <p className="text-gray-600">Reúna seus agentes para formar um time e defina como eles trabalharão juntos.</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar">
        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl mb-6 flex items-center gap-2">
            <Check className="w-5 h-5" />
            Squad criado com sucesso! Ele já está pronto para receber tarefas.
          </div>
        )}

        <form onSubmit={handleCreateSquad} className="space-y-8">
          {/* Seção 1: Configurações Básicas */}
          <div className="bg-gray-50 border border-gray-200 p-6 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold">1</span>
              Configurações do Squad
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Squad</label>
                <input
                  required
                  type="text"
                  value={squadName}
                  onChange={(e) => setSquadName(e.target.value)}
                  placeholder="Ex: Time de Criação de Conteúdo SEO"
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Pipeline</label>
                <select
                  value={pipelineType}
                  onChange={(e) => setPipelineType(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-white"
                >
                  <option value="sequential">Sequencial (Um após o outro)</option>
                  <option value="hierarchical">Hierárquico (Um gerente delega tarefas)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Seção 2: Seleção de Agentes */}
          <div className="bg-gray-50 border border-gray-200 p-6 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-600 text-white text-sm font-bold">2</span>
              Monte seu Time (Squad Party)
            </h3>
            
            <p className="text-sm text-gray-600 mb-4">
              Selecione os agentes na ordem em que eles devem atuar. A ordem de seleção define quem faz o trabalho primeiro.
            </p>

            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
              </div>
            ) : agents.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-xl">
                <p className="text-gray-500 font-medium">Você ainda não tem agentes.</p>
                <p className="text-sm text-gray-400">Vá para a aba "Meus Agentes" e crie pelo menos um.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {agents.map((agent) => {
                  const isSelected = selectedAgents.some(a => a.id === agent.id);
                  const selectedIndex = selectedAgents.findIndex(a => a.id === agent.id);

                  return (
                    <div 
                      key={agent.id}
                      onClick={() => toggleAgentSelection(agent)}
                      className={`relative cursor-pointer p-4 rounded-xl border-2 transition-all ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">
                          {selectedIndex + 1}
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isSelected ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                          <Bot className="w-5 h-5" />
                        </div>
                        <div className="overflow-hidden">
                          <h4 className="font-bold text-gray-900 truncate">{agent.name}</h4>
                          <p className="text-xs text-gray-500 truncate">{agent.role}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pipeline Visual Preview */}
            {selectedAgents.length > 0 && (
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h4 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wider">Preview do Fluxo</h4>
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedAgents.map((agent, index) => (
                    <div key={agent.id} className="flex items-center gap-2">
                      <div className="px-3 py-1.5 bg-gray-900 text-white text-sm rounded-lg font-medium">
                        {agent.name}
                      </div>
                      {index < selectedAgents.length - 1 && (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              disabled={isSaving || selectedAgents.length === 0}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95"
            >
              {isSaving ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Plus className="w-5 h-5" />
              )}
              {isSaving ? "Criando Squad..." : "Criar Novo Squad"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
