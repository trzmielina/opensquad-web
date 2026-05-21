-- ============================================================
-- SEED GH SQUADS — Execute em 2 passos no SQL Editor do Supabase
-- ============================================================

-- ============================================================
-- PASSO 1: Criar a organização GH
-- (Rode este bloco primeiro e anote o UUID retornado)
-- ============================================================
INSERT INTO organizations (name, slug)
VALUES ('GH Agência', 'gh-agencia')
ON CONFLICT (slug) DO NOTHING
RETURNING id, name, slug;


-- ============================================================
-- PASSO 2: Vincular SEU usuário como Admin
-- (Rode DEPOIS do Passo 1 — faz tudo automaticamente,
--  sem precisar copiar UUIDs)
-- ============================================================
UPDATE profiles
SET
  org_id     = (SELECT id FROM organizations WHERE slug = 'gh-agencia' LIMIT 1),
  role       = 'admin',
  updated_at = NOW()
WHERE id = (
  SELECT id FROM auth.users
  ORDER BY created_at DESC
  LIMIT 1
);

-- ============================================================
-- VERIFICAÇÃO: Rode para confirmar que deu certo
-- ============================================================
SELECT
  p.id,
  p.full_name,
  p.role,
  p.org_id,
  o.name   AS org_name,
  u.email
FROM profiles p
JOIN organizations o ON o.id = p.org_id
JOIN auth.users    u ON u.id = p.id;
