'use client'

import { useState, useMemo } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useApp, calcTaxBreakdown, formatElapsed } from '@/lib/store'
import type { MenuItem, PaymentMethod } from '@/types'
import CheckoutModal from '@/components/CheckoutModal'

// ---------------------------------------------------------------------------
// 注文入力ページ
// ---------------------------------------------------------------------------

export default function OrderPage() {
  const params   = useParams()
  const router   = useRouter()
  const tableId  = params.tableId as string

  const { state, addItem, removeItem, cancelOrder, closeOrder, getOrderByTableId } = useApp()
  const [activeCategory, setActiveCategory] = useState(state.menuCategories[0]?.id ?? '')
  const [showCheckout, setShowCheckout] = useState(false)

  const table = state.tables.find(t => t.id === tableId)
  const order = getOrderByTableId(tableId)

  const filteredItems = useMemo(
    () => state.menuItems.filter(m => m.categoryId === activeCategory && m.isAvailable),
    [state.menuItems, activeCategory]
  )

  const breakdown = useMemo(
    () => (order ? calcTaxBreakdown(order.items) : null),
    [order]
  )

  // テーブルまたは注文が存在しない場合（会計済みで戻ってきたケース等）
  if (!table || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <p className="text-gray-500 mb-4">このテーブルの注文情報が見つかりません</p>
          <button
            onClick={() => router.push('/')}
            className="text-indigo-600 hover:underline font-medium"
          >
            フロアマップへ戻る
          </button>
        </div>
      </div>
    )
  }

  const handleCheckoutConfirm = (method: PaymentMethod) => {
    closeOrder(order.id, tableId)
    setShowCheckout(false)
    router.push('/')
  }

  const handleCancelOrder = () => {
    if (!confirm('注文をキャンセルしてよろしいですか？')) return
    cancelOrder(order.id, tableId)
    router.push('/')
  }

  const qtyOf = (menuItemId: string) =>
    order.items.find(i => i.menuItemId === menuItemId)?.quantity ?? 0

  return (
    <div className="h-screen flex flex-col bg-gray-100 overflow-hidden">

      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200 px-5 py-3 flex items-center gap-4 shrink-0">
        <button
          onClick={() => router.push('/')}
          className="text-gray-500 hover:text-gray-800 transition-colors p-1 rounded-lg hover:bg-gray-100"
          aria-label="フロアマップへ戻る"
        >
          ← 戻る
        </button>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-black text-sm">{table.name}</span>
          </div>
          <div>
            <p className="font-semibold text-gray-900 leading-none">{table.name}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {order.numGuests}名 · {formatElapsed(order.startedAt)} 経過
            </p>
          </div>
        </div>

        <div className="flex-1" />

        <button
          onClick={handleCancelOrder}
          className="text-xs text-red-500 hover:text-red-700 border border-red-200
                     hover:border-red-400 px-3 py-1.5 rounded-lg transition-colors"
        >
          注文キャンセル
        </button>

        <button
          onClick={() => setShowCheckout(true)}
          disabled={order.items.length === 0}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300
                     text-white font-semibold px-5 py-2 rounded-xl transition-colors text-sm"
        >
          会計
          {breakdown && breakdown.total > 0 && (
            <span className="ml-2 tabular-nums">¥{breakdown.total.toLocaleString()}</span>
          )}
        </button>
      </header>

      {/* 本体 — 左パネル（注文）/ 右パネル（メニュー） */}
      <div className="flex flex-1 overflow-hidden">

        {/* ===== 左：注文一覧 ===== */}
        <aside className="w-72 shrink-0 bg-white border-r border-gray-200 flex flex-col">
          <div className="px-4 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-700">注文一覧</h2>
          </div>

          {order.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
              メニューを選択してください
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
              {order.items.map(item => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 bg-gray-50 rounded-xl px-3 py-2"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.menuName}</p>
                    <p className="text-xs text-gray-500 tabular-nums">
                      ¥{item.unitPrice.toLocaleString()} × {item.quantity}
                    </p>
                  </div>

                  {/* 数量調整 */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => removeItem(order.id, item.menuItemId)}
                      className="w-6 h-6 rounded-full bg-gray-200 hover:bg-gray-300
                                 flex items-center justify-center text-sm font-bold text-gray-600
                                 transition-colors"
                    >
                      −
                    </button>
                    <span className="text-sm font-semibold w-5 text-center tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => {
                        const mi = state.menuItems.find(m => m.id === item.menuItemId)
                        if (mi) addItem(order.id, mi)
                      }}
                      className="w-6 h-6 rounded-full bg-indigo-100 hover:bg-indigo-200
                                 flex items-center justify-center text-sm font-bold text-indigo-700
                                 transition-colors"
                    >
                      ＋
                    </button>
                  </div>

                  <p className="text-sm font-semibold text-gray-900 tabular-nums w-16 text-right">
                    ¥{(item.unitPrice * item.quantity).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* 小計 */}
          {breakdown && (
            <div className="border-t border-gray-200 px-4 py-4 space-y-1.5 bg-gray-50">
              {breakdown.standardBase > 0 && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>10%対象（税抜）</span>
                  <span className="tabular-nums">¥{breakdown.standardBase.toLocaleString()}</span>
                </div>
              )}
              {breakdown.standardTax > 0 && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>　消費税（10%）</span>
                  <span className="tabular-nums">¥{breakdown.standardTax.toLocaleString()}</span>
                </div>
              )}
              {breakdown.reducedBase > 0 && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>※8%対象（税抜）</span>
                  <span className="tabular-nums">¥{breakdown.reducedBase.toLocaleString()}</span>
                </div>
              )}
              {breakdown.reducedTax > 0 && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>　消費税（8%）</span>
                  <span className="tabular-nums">¥{breakdown.reducedTax.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-gray-900 pt-1 border-t border-gray-300">
                <span>合計（税込）</span>
                <span className="tabular-nums text-lg">¥{breakdown.total.toLocaleString()}</span>
              </div>
            </div>
          )}
        </aside>

        {/* ===== 右：メニュー ===== */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* カテゴリタブ */}
          <div className="bg-white border-b border-gray-200 px-4 py-2 flex gap-2 overflow-x-auto shrink-0">
            {state.menuCategories
              .slice()
              .sort((a, b) => a.displayOrder - b.displayOrder)
              .map(cat => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={[
                    'px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all',
                    activeCategory === cat.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
                  ].join(' ')}
                >
                  {cat.name}
                </button>
              ))}
          </div>

          {/* メニューグリッド */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredItems.map(item => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  quantity={qtyOf(item.id)}
                  onAdd={() => addItem(order.id, item)}
                  onRemove={() => removeItem(order.id, item.id)}
                />
              ))}
            </div>
          </div>
        </main>
      </div>

      {/* 会計モーダル */}
      {showCheckout && (
        <CheckoutModal
          order={order}
          onConfirm={handleCheckoutConfirm}
          onCancel={() => setShowCheckout(false)}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// MenuItemCard
// ---------------------------------------------------------------------------

function MenuItemCard({
  item, quantity, onAdd, onRemove,
}: {
  item: MenuItem
  quantity: number
  onAdd: () => void
  onRemove: () => void
}) {
  const isOrdered = quantity > 0

  return (
    <div
      className={[
        'relative rounded-2xl border-2 overflow-hidden transition-all',
        isOrdered
          ? 'border-indigo-400 bg-indigo-50 shadow-md'
          : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm',
      ].join(' ')}
    >
      {/* 数量バッジ */}
      {isOrdered && (
        <div className="absolute top-2 right-2 w-6 h-6 bg-indigo-600 text-white
                        rounded-full flex items-center justify-center text-xs font-bold">
          {quantity}
        </div>
      )}

      <div className="p-3">
        {/* 商品名 */}
        <p className="font-medium text-gray-900 text-sm leading-snug mb-1 pr-6">{item.name}</p>

        {/* 価格 + 税率 */}
        <div className="flex items-end justify-between mb-3">
          <p className="text-base font-bold text-gray-900 tabular-nums">
            ¥{item.price.toLocaleString()}
          </p>
          <span className="text-xs text-gray-400">
            税抜 {item.taxType === 'standard' ? '10%' : '※8%'}
          </span>
        </div>

        {/* 追加/削除ボタン */}
        <div className="flex gap-2">
          {isOrdered && (
            <button
              onClick={onRemove}
              className="flex-none w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200
                         flex items-center justify-center text-gray-600 font-bold transition-colors"
            >
              −
            </button>
          )}
          <button
            onClick={onAdd}
            className="flex-1 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700
                       text-white text-sm font-semibold transition-colors"
          >
            追加
          </button>
        </div>
      </div>
    </div>
  )
}
