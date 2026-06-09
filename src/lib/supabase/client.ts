import { createClient as _createClient } from '@supabase/supabase-js'

// 型なし（キャストはストア側で行う）
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseClientType = ReturnType<typeof _createClient<any>>

// ブラウザ用シングルトン
let client: SupabaseClientType | null = null

export function createClient(): SupabaseClientType {
  if (client) return client

  const url  = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key  = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error('SUPABASE env vars not set')
  }

  client = _createClient(url, key, {
    realtime: { params: { eventsPerSecond: 20 } },
  })
  return client
}

/** env vars が揃っているか確認（フォールバック判定用） */
export function isSupabaseConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
}
