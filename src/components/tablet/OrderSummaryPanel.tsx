'use client'

import type { Order } from '@/types'
import { calcTaxBreakdown, formatElapsed } from '@/lib/store'

interface Props {
  order: Order
}

export default function OrderSummaryPanel({ order }: Props) {
  const bd = calcTaxBreakdown(order.items)

  return (
    <div className="flex flex-col h-full bg-slate-800 border-r border-slate-700">

      {/* ── テーブル情報 ── */}
      <div className="px-6 py-5 border-b border-slate-700">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
            <span className="text-white font-black text-sm">{order.tableName}</span>
          </div>
          <div>
            <p className="font-bold text-white text-base leading-none">{order.tableName}</p>
            <p className="text-slate-400 text-xs mt-0.5">
              {order.numGuests}名 · {formatElapsed(order.startedAt)} 経過
            </p>
          </div>
        </div>
      </div>

      {/* ── 注文明細リスト ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <p className="text-slate-400 text-xs font-semibold uppercase tracking-wide mb-3 px-1">
          注文明細
        </p>

        {order.items.length === 0 ? (
          <p className="text-slate-600 text-sm text-center py-8">注文なし</p>
        ) : (
          <div className="space-y-2">
            {order.items.map(item => (
              <div
                key={item.id}
                className="flex items-center gap-3 bg-slate-700/60 rounded-xl px-4 py-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{item.menuName}</p>
                  <p className="text-slate-400 text-xs tabular-nums mt-0.5">
                    ¥{item.unitPrice.toLocaleString()} × {item.quantity}
                  </p>
                </div>
                <p className="text-white font-semibold tabular-nums text-sm shrink-0">
                  ¥{(item.unitPrice * item.quantity).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 税内訳 + 合計 ── */}
      <div className="shrink-0 border-t border-slate-700 px-5 py-5 space-y-2 bg-slate-800/80">
        {bd.standardBase > 0 && (
          <>
            <TaxRow label="10%対象（税抜）"  value={bd.standardBase} />
            <TaxRow label="　消費税（10%）"  value={bd.standardTax}  />
          </>
        )}
        {bd.reducedBase > 0 && (
          <>
            <TaxRow label="※8%対象（税抜）" value={bd.reducedBase}  />
            <TaxRow label="　消費税（8%）"   value={bd.reducedTax}   />
          </>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-600">
          <span className="font-bold text-white text-base">合計（税込）</span>
          <span className="font-black text-emerald-400 text-2xl tabular-nums">
            ¥{bd.total.toLocaleString()}
          </span>
        </div>

        <p className="text-slate-500 text-xs text-right tabular-nums">
          {order.items.reduce((s, i) => s + i.quantity, 0)} 品 ·{' '}
          {order.numGuests} 名
        </p>
      </div>
    </div>
  )
}

function TaxRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between text-xs text-slate-400">
      <span>{label}</span>
      <span className="tabular-nums">¥{value.toLocaleString()}</span>
    </div>
  )
}
