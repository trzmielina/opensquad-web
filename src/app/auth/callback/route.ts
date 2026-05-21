import { createClient } from '@/utils/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const redirectTo = searchParams.get('redirectTo') ?? '/dashboard'
  const org = searchParams.get('org')

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      if (org) {
        try {
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            // Verificar se o profile existe e org_id é nulo
            const { data: profile } = await supabase
              .from('profiles')
              .select('org_id')
              .eq('id', user.id)
              .single()

            if (profile && !profile.org_id) {
              await supabase
                .from('profiles')
                .update({ 
                  org_id: org,
                  updated_at: new Date().toISOString()
                })
                .eq('id', user.id)
            }
          }
        } catch (err) {
          console.error('Erro ao auto-vincular organização:', err)
        }
      }
      return NextResponse.redirect(`${origin}${redirectTo}`)
    }
  }

  // Erro no OAuth — volta para login
  return NextResponse.redirect(`${origin}/login?error=oauth_failed`)
}
