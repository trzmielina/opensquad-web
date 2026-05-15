-- 1. Company Context (Equivalente ao company.md e preferences.md)
CREATE TABLE company_context (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  website_url TEXT,
  description TEXT,
  target_audience TEXT,
  tone_of_voice TEXT,
  preferred_language TEXT DEFAULT 'pt-BR',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Agents (Equivalente aos arquivos .agent.md)
CREATE TABLE agents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  system_prompt TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Squads (Equivalente ao squad.yaml)
CREATE TABLE squads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  pipeline_instructions TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Squad Party (Relacionamento NxN entre Squads e Agentes)
CREATE TABLE squad_agents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id UUID REFERENCES squads(id) ON DELETE CASCADE,
  agent_id UUID REFERENCES agents(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(squad_id, agent_id)
);

-- Políticas de Segurança (Row Level Security)
ALTER TABLE company_context ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Ver_Contexto" ON company_context FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Inserir_Contexto" ON company_context FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Atualizar_Contexto" ON company_context FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Ver_Agentes" ON agents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Criar_Agentes" ON agents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Atualizar_Agentes" ON agents FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Deletar_Agentes" ON agents FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Ver_Squads" ON squads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Criar_Squads" ON squads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Atualizar_Squads" ON squads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Deletar_Squads" ON squads FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Ver_Membros" ON squad_agents FOR SELECT USING (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.user_id = auth.uid()));
CREATE POLICY "Add_Membros" ON squad_agents FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.user_id = auth.uid()));
CREATE POLICY "Remover_Membros" ON squad_agents FOR DELETE USING (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.user_id = auth.uid()));
