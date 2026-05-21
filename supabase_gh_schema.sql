-- ============================================================
-- GH SQUADS PLATFORM — Migration Limpa v2.0
-- ⚠️  Execute TODO este bloco de uma vez no SQL Editor do Supabase
-- ============================================================

-- ============================================================
-- PASSO 1: LIMPAR OBJETOS ANTIGOS (triggers, funções, policies)
-- ============================================================

-- Remover triggers do schema anterior
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS get_user_org_id() CASCADE;
DROP FUNCTION IF EXISTS get_user_role() CASCADE;

-- Remover tabelas do schema ANTIGO (opensquad original)
DROP TABLE IF EXISTS squad_agents CASCADE;
DROP TABLE IF EXISTS squads CASCADE;
DROP TABLE IF EXISTS agents CASCADE;
DROP TABLE IF EXISTS company_context CASCADE;

-- Remover tabelas do schema NOVO (caso tenha rodado parcialmente)
DROP TABLE IF EXISTS client_collaborators CASCADE;
DROP TABLE IF EXISTS social_imports CASCADE;
DROP TABLE IF EXISTS execution_history CASCADE;
DROP TABLE IF EXISTS prompt_library CASCADE;
DROP TABLE IF EXISTS squad_agents CASCADE;
DROP TABLE IF EXISTS squads CASCADE;
DROP TABLE IF EXISTS agents CASCADE;
DROP TABLE IF EXISTS client_knowledge CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- ============================================================
-- PASSO 2: CRIAR TABELAS NA ORDEM CORRETA
-- ============================================================

-- 1. ORGANIZATIONS
CREATE TABLE organizations (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  logo_url    TEXT,
  plan        TEXT DEFAULT 'starter' CHECK (plan IN ('starter', 'pro', 'enterprise')),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 2. PROFILES (estende auth.users)
CREATE TABLE profiles (
  id          UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  org_id      UUID REFERENCES organizations(id) ON DELETE SET NULL,
  full_name   TEXT,
  avatar_url  TEXT,
  role        TEXT DEFAULT 'member' CHECK (role IN ('admin', 'manager', 'member')),
  is_active   BOOLEAN DEFAULT true,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CLIENTS
CREATE TABLE clients (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id        UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name          TEXT NOT NULL,
  website       TEXT,
  industry      TEXT,
  logo_url      TEXT,
  primary_color TEXT,
  status        TEXT DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_by    UUID REFERENCES auth.users(id),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CLIENT KNOWLEDGE BASE
CREATE TABLE client_knowledge (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id   UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  type        TEXT NOT NULL CHECK (type IN ('brandbook', 'voice', 'style', 'competitor', 'audience', 'guidelines', 'other')),
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  metadata    JSONB DEFAULT '{}',
  created_by  UUID REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 5. AGENTS
CREATE TABLE agents (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id        UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL,
  specialty     TEXT CHECK (specialty IN ('redator', 'seo', 'social', 'designer', 'copy', 'analytics', 'ilustrador', 'estrategista', 'geral')),
  system_prompt TEXT NOT NULL,
  avatar_url    TEXT,
  skills        JSONB DEFAULT '[]',
  is_active     BOOLEAN DEFAULT true,
  created_by    UUID REFERENCES auth.users(id),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- 6. SQUADS
CREATE TABLE squads (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id                UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  client_id             UUID REFERENCES clients(id) ON DELETE SET NULL,
  name                  TEXT NOT NULL,
  description           TEXT,
  pipeline_type         TEXT DEFAULT 'sequential' CHECK (pipeline_type IN ('sequential', 'parallel', 'hybrid')),
  pipeline_instructions TEXT,
  mode                  TEXT DEFAULT 'geral' CHECK (mode IN ('redator', 'seo', 'social', 'designer', 'copy', 'analytics', 'ilustrador', 'geral')),
  is_active             BOOLEAN DEFAULT true,
  created_by            UUID REFERENCES auth.users(id),
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

-- 7. SQUAD AGENTS (N:N)
CREATE TABLE squad_agents (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id        UUID REFERENCES squads(id) ON DELETE CASCADE NOT NULL,
  agent_id        UUID REFERENCES agents(id) ON DELETE CASCADE NOT NULL,
  execution_order INTEGER DEFAULT 0,
  joined_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(squad_id, agent_id)
);

-- 8. PROMPT LIBRARY
CREATE TABLE prompt_library (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id      UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  client_id   UUID REFERENCES clients(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  content     TEXT NOT NULL,
  category    TEXT DEFAULT 'geral' CHECK (category IN ('redacao', 'seo', 'social', 'design', 'copy', 'analytics', 'estrategia', 'geral')),
  tags        TEXT[] DEFAULT '{}',
  usage_count INTEGER DEFAULT 0,
  is_public   BOOLEAN DEFAULT false,
  created_by  UUID REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 9. EXECUTION HISTORY
CREATE TABLE execution_history (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  squad_id    UUID REFERENCES squads(id) ON DELETE SET NULL,
  client_id   UUID REFERENCES clients(id) ON DELETE SET NULL,
  org_id      UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  user_id     UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  input       TEXT NOT NULL,
  output      TEXT,
  model       TEXT,
  tokens_used INTEGER DEFAULT 0,
  duration_ms INTEGER,
  status      TEXT DEFAULT 'completed' CHECK (status IN ('completed', 'failed', 'partial')),
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 10. SOCIAL IMPORTS
CREATE TABLE social_imports (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id         UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  org_id            UUID REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  platform          TEXT NOT NULL CHECK (platform IN ('linkedin', 'instagram', 'tiktok', 'google_analytics', 'google_search_console', 'facebook', 'youtube')),
  content_type      TEXT,
  raw_data          JSONB DEFAULT '{}',
  processed_summary TEXT,
  imported_by       UUID REFERENCES auth.users(id),
  processed_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 11. CLIENT COLLABORATORS
CREATE TABLE client_collaborators (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id    UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  access_level TEXT DEFAULT 'member' CHECK (access_level IN ('full', 'member', 'readonly')),
  assigned_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(client_id, user_id)
);

-- ============================================================
-- PASSO 3: FUNÇÕES HELPER (criadas DEPOIS das tabelas)
-- ============================================================

CREATE OR REPLACE FUNCTION get_user_org_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM profiles WHERE id = auth.uid() LIMIT 1;
$$;

-- ============================================================
-- PASSO 4: ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE organizations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles            ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients             ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_knowledge    ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents              ENABLE ROW LEVEL SECURITY;
ALTER TABLE squads              ENABLE ROW LEVEL SECURITY;
ALTER TABLE squad_agents        ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_library      ENABLE ROW LEVEL SECURITY;
ALTER TABLE execution_history   ENABLE ROW LEVEL SECURITY;
ALTER TABLE social_imports      ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_collaborators ENABLE ROW LEVEL SECURITY;

-- Organizations
CREATE POLICY "org_select" ON organizations
  FOR SELECT USING (id = get_user_org_id());

-- Profiles
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (org_id = get_user_org_id() OR id = auth.uid());

CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- Clients
CREATE POLICY "clients_select" ON clients
  FOR SELECT USING (org_id = get_user_org_id());

CREATE POLICY "clients_insert" ON clients
  FOR INSERT WITH CHECK (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

CREATE POLICY "clients_update" ON clients
  FOR UPDATE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

CREATE POLICY "clients_delete" ON clients
  FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() = 'admin');

-- Client Knowledge
CREATE POLICY "ck_select" ON client_knowledge
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_knowledge.client_id AND c.org_id = get_user_org_id())
  );

CREATE POLICY "ck_insert" ON client_knowledge
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_knowledge.client_id AND c.org_id = get_user_org_id())
  );

CREATE POLICY "ck_update" ON client_knowledge
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_knowledge.client_id AND c.org_id = get_user_org_id())
  );

CREATE POLICY "ck_delete" ON client_knowledge
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_knowledge.client_id AND c.org_id = get_user_org_id())
  );

-- Agents
CREATE POLICY "agents_select" ON agents
  FOR SELECT USING (org_id = get_user_org_id());

CREATE POLICY "agents_insert" ON agents
  FOR INSERT WITH CHECK (org_id = get_user_org_id());

CREATE POLICY "agents_update" ON agents
  FOR UPDATE USING (org_id = get_user_org_id());

CREATE POLICY "agents_delete" ON agents
  FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

-- Squads
CREATE POLICY "squads_select" ON squads
  FOR SELECT USING (org_id = get_user_org_id());

CREATE POLICY "squads_insert" ON squads
  FOR INSERT WITH CHECK (org_id = get_user_org_id());

CREATE POLICY "squads_update" ON squads
  FOR UPDATE USING (org_id = get_user_org_id());

CREATE POLICY "squads_delete" ON squads
  FOR DELETE USING (org_id = get_user_org_id() AND get_user_role() IN ('admin', 'manager'));

-- Squad Agents
CREATE POLICY "sa_select" ON squad_agents
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM squads s WHERE s.id = squad_agents.squad_id AND s.org_id = get_user_org_id())
  );

CREATE POLICY "sa_insert" ON squad_agents
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM squads s WHERE s.id = squad_agents.squad_id AND s.org_id = get_user_org_id())
  );

CREATE POLICY "sa_delete" ON squad_agents
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM squads s WHERE s.id = squad_agents.squad_id AND s.org_id = get_user_org_id())
  );

-- Prompt Library
CREATE POLICY "pl_select" ON prompt_library
  FOR SELECT USING (org_id = get_user_org_id() OR is_public = true);

CREATE POLICY "pl_insert" ON prompt_library
  FOR INSERT WITH CHECK (org_id = get_user_org_id());

CREATE POLICY "pl_update" ON prompt_library
  FOR UPDATE USING (org_id = get_user_org_id());

CREATE POLICY "pl_delete" ON prompt_library
  FOR DELETE USING (org_id = get_user_org_id());

-- Execution History
CREATE POLICY "eh_select" ON execution_history
  FOR SELECT USING (org_id = get_user_org_id());

CREATE POLICY "eh_insert" ON execution_history
  FOR INSERT WITH CHECK (org_id = get_user_org_id());

-- Social Imports
CREATE POLICY "si_select" ON social_imports
  FOR SELECT USING (org_id = get_user_org_id());

CREATE POLICY "si_insert" ON social_imports
  FOR INSERT WITH CHECK (org_id = get_user_org_id());

-- Client Collaborators
CREATE POLICY "cc_select" ON client_collaborators
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_collaborators.client_id AND c.org_id = get_user_org_id())
  );

CREATE POLICY "cc_insert" ON client_collaborators
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_collaborators.client_id AND c.org_id = get_user_org_id())
    AND get_user_role() IN ('admin', 'manager')
  );

CREATE POLICY "cc_delete" ON client_collaborators
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM clients c WHERE c.id = client_collaborators.client_id AND c.org_id = get_user_org_id())
    AND get_user_role() IN ('admin', 'manager')
  );

-- ============================================================
-- PASSO 5: TRIGGER — Auto-criar profile ao fazer signup
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.raw_user_meta_data->>'avatar_url',
    'member'
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name  = COALESCE(EXCLUDED.full_name, profiles.full_name),
        avatar_url = COALESCE(EXCLUDED.avatar_url, profiles.avatar_url),
        updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- PASSO 6: SEED INICIAL
-- Descomente e execute DEPOIS de fazer o primeiro login Google
-- ============================================================

-- 6a. Criar a organização GH:
-- INSERT INTO organizations (name, slug) VALUES ('GH Agência', 'gh-agencia')
-- RETURNING id;  -- Copie o UUID gerado

-- 6b. Associar seu usuário como admin (substitua os UUIDs):
-- UPDATE profiles
-- SET org_id = 'UUID_DA_ORGANIZACAO_AQUI',
--     role   = 'admin',
--     full_name = 'Seu Nome'
-- WHERE id = 'UUID_DO_SEU_USUARIO_AQUI';

-- Para descobrir seu user_id:
-- SELECT id, email FROM auth.users ORDER BY created_at DESC LIMIT 5;
-- ============================================================
