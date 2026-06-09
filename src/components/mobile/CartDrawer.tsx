'use client'

import { useEffect } from 'react'
import type { Order, MenuItem } from '@/types'
import { calcTaxBreakdown } from '@/lib/store'
import { useApp } from '@/lib/store'

interface Props {
  order: Order
  onClose: () => void
  onConfirm: () => void
}

export default function CartDrawer({ order, onClose, onConfirm }: Props) {
  const { addItem, removeItem, state } = useApp()
  const breakdown = calcTaxBreakdown(order.items)

  // バックグラウンドスクロールを止める
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <>
      {/* オーバーレイ */}
      <div
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onClose}
        aria-hidden
      />

      {/* ドロワー本体 */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50
                   bg-white rounded-t-3xl shadow-2xl
                   flex flex-col"
        style={{ maxHeight: '80dvh' }}
        role="dialog"
        aria-label="カート確認"
      >
        {/* ハンドル */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* タイトル行 */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 shrink-0">
          <h2 className="font-bold text-gray-900 text-base">注文内容の確認</h2>
          <button
            onClick={onClose}
            aria-label="閉じる"
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center
                       text-gray-500 active:bg-gray-200 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 注文リスト（スクロール可能） */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 space-y-2">
          {order.items.map(item => (
            <div
              key={item.id}
              className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-3"
            >
              {/* 商品名・単価 */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{item.menuName}</p>
                <p className="text-xs text-gray-500 tabular-nums mt-0.5">
                  ¥{item.unitPrice.toLocaleString()} × {item.quantity}
                </p>
              </div>

              {/* 数量コントロール */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => removeItem(order.id, item.menuItemId)}
                  aria-label="1つ減らす"
                  className="w-8 h-8 rounded-full bg-white border border-gray-200
                             flex items-center justify-center text-gray-600 text-sm font-bold
                             active:bg-gray-100 transition-colors"
                >
                  −
                </button>
                <span className="w-5 text-center text-sm font-bold tabular-nums">
                  {item.quantity}
                </span>
                <button
                  onClick={() => {
                    const mi = state.menuItems.find(m => m.id === item.menuItemId)
                    if (mi) addItem(order.id, mi)
                  }}
                  aria-label="1つ増やす"
                  className="w-8 h-8 rounded-full bg-indigo-100
                             flex items-center justify-center text-indigo-700 text-sm font-bold
                             active:bg-indigo-200 transition-colors"
                >
                  ＋
                </button>
              </div>

              {/* 小計 */}
              <p className="text-sm font-bold text-gray-900 tabular-nums w-16 text-right shrink-0">
                ¥{(item.unitPrice * item.quantity).toLocaleString()}
              </p>
            </div>
          ))}
        </div>

        {/* 合計・確定エリア */}
        <div className="border-t border-gray-100 px-5 pt-4 pb-6 shrink-0 space-y-3 bg-white">
          {/* 税内訳（小さく） */}
          <div className="space-y-1">
            {breakdown.standardBase > 0 && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>10%対象（税抜）</span>
                <span className="tabular-nums">¥{breakdown.standardBase.toLocaleString()}</span>
              </div>
            )}
            {breakdown.standardTax > 0 && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>　消費税（10%）</span>
                <span className="tabular-nums">¥{breakdown.standardTax.toLocaleString()}</span>
              </div>
            )}
          </div>

          {/* 税込合計 */}
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gray-700">合計（税込）</span>
            <span className="text-2xl font-bold text-gray-900 tabular-nums">
              ¥{breakdown.total.toLocaleString()}
            </span>
          </div>

          {/* 注文確定ボタン */}
          <button
            onClick={onConfirm}
            className="w-full py-4 bg-indigo-600 active:bg-indigo-700
                       text-white font-bold text-base rounded-2xl
                       transition-colors shadow-lg shadow-indigo-200"
          >
            注文を確定する（{order.items.reduce((s, i) => s + i.quantity, 0)}品）
          </button>
        </div>
      </div>
    </>
  )
}
