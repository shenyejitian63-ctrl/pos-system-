'use client'

/**
 * store.tsx — 計算ユーティリティ + supabase-store への再エクスポート
 */

import type { OrderItem, TaxBreakdown } from '@/types'

export { AppProvider, useApp } from './supabase-store'

// ─── 税計算 ────────────────────────────────────────────────────────────────

export function calcTaxBreakdown(items: OrderItem[]): TaxBreakdown {
  let standardBase = 0
  let reducedBase  = 0

  for (const item of items) {
    const lineTotal = item.unitPrice * item.quantity
    if (item.taxType === 'standard') standardBase += lineTotal
    else                             reducedBase  += lineTotal
  }

  const standardTax = Math.floor(standardBase * 0.1)
  const reducedTax  = Math.floor(reducedBase  * 0.08)
  const subtotal    = standardBase + reducedBase
  const total       = subtotal + standardTax + reducedTax

  return { standardBase, standardTax, reducedBase, reducedTax, subtotal, total }
}

// ─── 経過時間フォーマット ──────────────────────────────────────────────────

export function formatElapsed(startedAt: string): string {
  const minutes = Math.floor((Date.now() - new Date(startedAt).getTime()) / 60_000)
  if (minutes < 60) return `${minutes}分`
  return `${Math.floor(minutes / 60)}時間${minutes % 60}分`
}
