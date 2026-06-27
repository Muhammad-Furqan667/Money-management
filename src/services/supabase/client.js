import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // eslint-disable-next-line no-console
  console.error(
    'Missing Supabase credentials. Copy .env.example to .env and fill in your project URL and anon key.'
  )
}

// We are NOT using Supabase Auth (auth: { persistSession: false }) because
// this app uses a fully custom name+password auth system (see /supabase/*.sql).
// All data access happens exclusively through SECURITY DEFINER RPC functions
// gated by our own session token, never through direct table queries.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
})
