-- ============================================================
-- GH SQUADS PLATFORM — Schema Multi-tenant v1.0
-- Executar no Supabase SQL Editor
-- ============================================================

-- ============================================================
-- 1. ORGANIZATIONS (A GH é uma organização)
-- ============================================================
CREATE TABLE IF NOT EXISTS organizations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  plan TEXT DEFAULT 'starter' CHECK (plan IN ('starter', 'pro', 'enterprise')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 2. PROFILES (Colaboradores da GH — extende auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'manager', 'member')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 3. CLIENTS (Clientes que a GH atende)
-- ============================================================
CREATE TABLE IF NOT EXISTS clients (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  website TEXT,
  industry TEXT,
  logo_url TEXT,
  primary_color TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 4. CLIENT KNOWLEDGE BASE (Brandbook, Tom de Voz, Estilo)
-- ============================================================
CREATE TABLE IF NOT EXISTS client_knowledge (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('brandbook', 'voice', 'style', 'competitor', 'audience', 'guidelines', 'other')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 5. AGENTS (Agentes de IA — agora vinculados à organização)
-- ============================================================
CREATE TABLE IF NOT EXISTS agents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  specialty TEXT CHECK (specialty IN ('redator', 'seo', 'social', 'designer', 'copy', 'analytics', 'ilustrador', 'estrategista', 'geral')),
  system_prompt TEXT NOT NULL,
  avatar_url TEXT,
  skills JSONB DEFAULT '[]',
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 6. SQUADS (Vinculados à organização e ao cliente)
-- ============================================================
CREATE TABLE IF NOT EXISTS squads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  pipeline_type TEXT DEFAULT 'sequential' CHECK (pipeline_type IN ('sequential', 'parallel', 'hybrid')),
  pipeline_instructions TEXT,
  mode TEXT DEFAULT 'geral' CHECK (mode IN ('redator', 'seo', 'social', 'designer', 'copy', 'analytics', 'ilustrador', 'geral')),
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 7. SQUAD AGENTS (Relacionamento NxN com ordem de execução)
-- ============================================================
CREATE TABLE IF NOT EXISTS squad_agents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id UUID REFERENCES squads(id) ON DELETE CASCADE NOT NULL,
  agent_id UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
  execution_order INTEGER DEFAULT 0,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(squad_id, agent_id)
);

-- ============================================================
-- 8. PROMPT LIBRARY (Biblioteca de prompts reutilizáveis)
-- ============================================================
CREATE TABLE IF NOT EXISTS prompt_library (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT DEFAULT 'geral' CHECK (category IN ('redacao', 'seo', 'social', 'design', 'copy', 'analytics', 'estrategia', 'geral')),
  tags TEXT[] DEFAULT '{}',
  usage_count INTEGER DEFAULT 0,
  is_public BOOLEAN DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 9. EXECUTION HISTORY (Memória histórica de todas as sessões)
-- ============================================================
CREATE TABLE IF NOT EXISTS execution_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id UUID REFERENCES squads(id) ON DELETE SET NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  input TEXT NOT NULL,
  output TEXT,
  model TEXT,
  tokens_used INTEGER DEFAULT 0,
  duration_ms INTEGER,
  status TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'failed', 'partial')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 10. SOCIAL IMPORTS (Importações de redes sociais)
-- ============================================================
CREATE TABLE IF NOT EXISTS social_imports (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'instagram', 'tiktok', 'google_analytics', 'google_search_console', 'facebook', 'youtube')),
  content_type TEXT,
  raw_data JSONB DEFAULT '{}',
  processed_summary TEXT,
  imported_by UUID REFERENCES auth.users(id),
  processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================
-- 11. CLIENT COLLABORATORS (Quais usuários têm acesso a qual cliente)
-- ============================================================
CREATE TABLE IF NOT EXISTS client_collaborators (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  access_level TEXT DEFAULT 'member' CHECK (access_level IN ('full', 'member', 'readonly')),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(client_id, user_id)
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_knowledge ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE squads ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_collaborators ENABLE ROW LEVEL SECURITY;

-- Helper function: retorna org_id do usuário autenticado
CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Helper function: verifica role do usuário
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Organizations: usuário só vê sua própria org
CREATE POLICY "org_select" ON organizations FOR SELECT USING (id = get_user_org_id());

-- Profiles: usuário vê perfis da mesma org
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (id = auth.uid());

-- Clients: usuário vê clientes da sua org
CREATE POLICY "clients_select" ON clients FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "clients_insert" ON clients FOR INSERT WITH CHECK (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));
CREATE POLICY "clients_update" ON clients FOR UPDATE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));
CREATE POLICY "clients_delete" ON clients FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() = 'admin');

-- Client Knowledge: acesso pela org
CREATE POLICY "ck_select" ON client_knowledge FOR SELECT USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_knowledge.client_id AND clients.org_id = get_user_org_id()));
CREATE POLICY "ck_insert" ON client_knowledge FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_knowledge.client_id AND clients.org_id = get_user_org_id()));
CREATE POLICY "ck_update" ON client_knowledge FOR UPDATE USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_knowledge.client_id AND clients.org_id = get_user_org_id()));
CREATE POLICY "ck_delete" ON client_knowledge FOR DELETE USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_knowledge.client_id AND clients.org_id = get_user_org_id()));

-- Agents: acesso pela org
CREATE POLICY "agents_select" ON agents FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "agents_insert" ON agents FOR INSERT WITH CHECK (org_id = get_user_org_id());
CREATE POLICY "agents_update" ON agents FOR UPDATE USING (org_id = get_user_org_id());
CREATE POLICY "agents_delete" ON agents FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

-- Squads: acesso pela org
CREATE POLICY "squads_select" ON squads FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "squads_insert" ON squads FOR INSERT WITH CHECK (org_id = get_user_org_id());
CREATE POLICY "squads_update" ON squads FOR UPDATE USING (org_id = get_user_org_id());
CREATE POLICY "squads_delete" ON squads FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

-- Squad Agents
CREATE POLICY "sa_select" ON squad_agents FOR SELECT USING (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.org_id = get_user_org_id()));
CREATE POLICY "sa_insert" ON squad_agents FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.org_id = get_user_org_id()));
CREATE POLICY "sa_delete" ON squad_agents FOR DELETE USING (EXISTS (SELECT 1 FROM squads WHERE squads.id = squad_agents.squad_id AND squads.org_id = get_user_org_id()));

-- Prompt Library
CREATE POLICY "pl_select" ON prompt_library FOR SELECT USING (org_id = get_user_org_id() OR is_public = true);
CREATE POLICY "pl_insert" ON prompt_library FOR INSERT WITH CHECK (org_id = get_user_org_id());
CREATE POLICY "pl_update" ON prompt_library FOR UPDATE USING (org_id = get_user_org_id());
CREATE POLICY "pl_delete" ON prompt_library FOR DELETE USING (org_id = get_user_org_id());

-- Execution History
CREATE POLICY "eh_select" ON execution_history FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "eh_insert" ON execution_history FOR INSERT WITH CHECK (org_id = get_user_org_id());

-- Social Imports
CREATE POLICY "si_select" ON social_imports FOR SELECT USING (org_id = get_user_org_id());
CREATE POLICY "si_insert" ON social_imports FOR INSERT WITH CHECK (org_id = get_user_org_id());

-- Client Collaborators
CREATE POLICY "cc_select" ON client_collaborators FOR SELECT USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_collaborators.client_id AND clients.org_id = get_user_org_id()));
CREATE POLICY "cc_insert" ON client_collaborators FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_collaborators.client_id AND clients.org_id = get_user_org_id()) AND get_user_role() IN ('admin', 'manager'));
CREATE POLICY "cc_delete" ON client_collaborators FOR DELETE USING (EXISTS (SELECT 1 FROM clients WHERE clients.id = client_collaborators.client_id AND clients.org_id = get_user_org_id()) AND get_user_role() IN ('admin', 'manager'));

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP (Trigger)
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    'member'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- SEED: Organização GH
-- (Execute após criar o primeiro usuário admin)
-- INSERT INTO organizations (name, slug) VALUES ('GH Agência', 'gh-agencia');
-- UPDATE profiles SET org_id = '<org_id>', role = 'admin' WHERE id = '<user_id>';
-- ============================================================
