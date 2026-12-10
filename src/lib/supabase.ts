import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

function isSupabaseApiUrl(value: string) {
  try {
    const parsed = new URL(value)
    return (parsed.protocol === 'https:' || parsed.hostname === 'localhost')
      && parsed.hostname !== 'supabase.com'
      && parsed.hostname !== 'www.supabase.com'
      && parsed.pathname === '/'
  } catch {
    return false
  }
}

export const supabase = url && key && isSupabaseApiUrl(url)
  && !url.includes('YOUR_PROJECT_REF')
  ? createClient(url, key)
  : null
