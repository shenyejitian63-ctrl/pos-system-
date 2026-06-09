'use client'

import { useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useApp, calcTaxBreakdown, formatElapsed } from '@/lib/store'
import MenuItemCard from '@/components/mobile/MenuItemCard'
import CartDrawer from '@/components/mobile/CartDrawer'

export default function MobileOrderPage() {
  const { tableId } = useParams<{ tableId: string }>()
  const router = useRouter()
  const { state, addItem, removeItem, getOrderByTableId } = useApp()

  const [activeCategoryId, setActiveCategoryId] = useState(
    state.menuCategories[0]?.id ?? ''
  )
  const [cartOpen, setCartOpen] = useState(false)
  const [confirmed, setConfirmed] = useState(false)

  const table = state.tables.find(t => t.id === tableId)
  const order = getOrderByTableId(tableId)

  const menuInCategory = useMemo(
    () => state.menuItems.filter(m => m.categoryId === activeCategoryId && m.isAvailable),
    [state.menuItems, activeCategoryId]
  )

  const cartCount = order?.items.reduce((s, i) => s + i.quantity, 0) ?? 0
  const cartTotal = order ? calcTaxBreakdown(order.items).total : 0

  // ─── エラー画面 ────────────────────────────────────────────
  if (!table || !order) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-gray-50 px-6">
        <p className="text-gray-500 text-sm text-center">
          このテーブルの注文情報が見つかりません
        </p>
        <button
          onClick={() => router.push('/mobile')}
          className="text-indigo-600 font-medium text-sm"
        >
          テーブル一覧へ戻る
        </button>
      </div>
    )
  }

  // ─── 注文確定ハンドラ ───────────────────────────────────────
  const handleConfirm = () => {
    setCartOpen(false)
    setConfirmed(true)
    // TODO: Supabase へ order_items を INSERT する処理をここに追加
    setTimeout(() => {
      setConfirmed(false)
    }, 2000)
  }

  // ─── 画面 ─────────────────────────────────────────────────
  return (
    <div className="flex flex-col bg-gray-50" style={{ height: '100dvh' }}>

      {/* ── ヘッダー ── */}
      <header className="shrink-0 bg-white border-b border-gray-200 px-4 py-3
                         flex items-center gap-3 safe-top">
        <button
          onClick={() => router.push('/mobile')}
          aria-label="テーブル一覧へ戻る"
          className="w-9 h-9 rounded-xl bg-gray-100 active:bg-gray-200
                     flex items-center justify-center text-gray-600 text-lg shrink-0"
        >
          ‹
        </button>

        {/* テーブル情報 */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900 text-base leading-none">{table.name}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            {order.numGuests}名 · {formatElapsed(order.startedAt)} 経過
          </p>
        </div>

        {/* 滞在バッジ */}
        <span className="shrink-0 text-xs font-medium px-2.5 py-1
                         bg-red-50 text-red-600 rounded-full border border-red-100">
          使用中
        </span>
      </header>

      {/* ── カテゴリタブ ── */}
      <div className="shrink-0 bg-white border-b border-gray-100">
        <div className="flex gap-2 px-4 py-2.5 overflow-x-auto no-scrollbar">
          {state.menuCategories
            .slice()
            .sort((a, b) => a.displayOrder - b.displayOrder)
            .map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategoryId(cat.id)}
                className={[
                  'shrink-0 px-4 py-2 rounded-full text-sm font-semibold',
                  'transition-all duration-150 whitespace-nowrap',
                  activeCategoryId === cat.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 active:bg-gray-200',
                ].join(' ')}
              >
                {cat.name}
              </button>
            ))}
        </div>
      </div>

      {/* ── メニューグリッド ── */}
      <main className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-2">
        <div className="grid grid-cols-2 gap-3">
          {menuInCategory.map(item => {
            const qty = order.items.find(i => i.menuItemId === item.id)?.quantity ?? 0
            return (
              <MenuItemCard
                key={item.id}
                item={item}
                quantity={qty}
                onAdd={() => addItem(order.id, item)}
                onRemove={() => removeItem(order.id, item.id)}
              />
            )
          })}
        </div>
      </main>

      {/* ── カートバー（常時表示） ── */}
      <div className="shrink-0 bg-white border-t border-gray-200 px-4 py-3 safe-bottom">
        {cartCount === 0 ? (
          <div className="h-14 flex items-center justify-center text-sm text-gray-400">
            メニューを選択してください
          </div>
        ) : (
          <button
            onClick={() => setCartOpen(true)}
            className="w-full h-14 rounded-2xl bg-indigo-600 active:bg-indigo-700
                       text-white font-bold text-base transition-colors
                       flex items-center justify-between px-5
                       shadow-lg shadow-indigo-200"
          >
            {/* 個数バッジ */}
            <span className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center
                             text-sm font-bold tabular-nums">
              {cartCount}
            </span>

            <span>注文内容を確認</span>

            {/* 金額 */}
            <span className="tabular-nums font-bold text-base">
              ¥{cartTotal.toLocaleString()}
            </span>
          </button>
        )}
      </div>

      {/* ── カートドロワー ── */}
      {cartOpen && (
        <CartDrawer
          order={order}
          onClose={() => setCartOpen(false)}
          onConfirm={handleConfirm}
        />
      )}

      {/* ── 注文確定トースト ── */}
      {confirmed && (
        <div
          className="fixed inset-x-4 bottom-24 z-50
                     bg-emerald-500 text-white text-sm font-semibold
                     rounded-2xl px-5 py-4 text-center shadow-xl
                     animate-in fade-in slide-in-from-bottom-4 duration-300"
        >
          ✅ 注文を送信しました
        </div>
      )}
    </div>
  )
}
