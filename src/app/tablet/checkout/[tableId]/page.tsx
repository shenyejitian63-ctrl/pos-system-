'use client'

import { useParams, useRouter } from 'next/navigation'
import { useApp } from '@/lib/store'
import OrderSummaryPanel from '@/components/tablet/OrderSummaryPanel'
import BillPanel from '@/components/tablet/BillPanel'

export default function TabletCheckoutPage() {
  const { tableId } = useParams<{ tableId: string }>()
  const router      = useRouter()
  const { state, closeOrder, getOrderByTableId } = useApp()

  const table = state.tables.find(t => t.id === tableId)
  const order = getOrderByTableId(tableId)

  // ── エラー画面 ──
  if (!table || !order) {
    return (
      <div className="h-screen bg-slate-900 flex flex-col items-center justify-center gap-4">
        <p className="text-slate-400">注文情報が見つかりません</p>
        <button
          onClick={() => router.push('/tablet')}
          className="text-indigo-400 hover:text-indigo-300 font-medium text-sm underline"
        >
          ← テーブル一覧へ戻る
        </button>
      </div>
    )
  }

  // 会計完了コールバック（BillPanel から呼ばれる）
  const handleClose = () => {
    closeOrder(order.id, tableId)
    router.push('/tablet')
  }

  return (
    <div className="h-screen bg-slate-900 flex flex-col overflow-hidden">

      {/* ── ヘッダー ── */}
      <header className="shrink-0 bg-slate-800 border-b border-slate-700
                         px-6 py-3 flex items-center gap-4">
        <button
          onClick={() => router.push('/tablet')}
          className="w-9 h-9 rounded-xl bg-slate-700 hover:bg-slate-600
                     flex items-center justify-center text-slate-300 text-xl transition-colors"
        >
          ‹
        </button>
        <div>
          <p className="font-bold text-white text-base leading-none">
            {table.name} — 会計
          </p>
          <p className="text-slate-400 text-xs mt-0.5">
            テーブルを選択して会計モードを選んでください
          </p>
        </div>
      </header>

      {/* ── 2ペインレイアウト ── */}
      <div className="flex-1 flex overflow-hidden">

        {/* 左ペイン：注文明細（固定幅） */}
        <div className="w-[340px] xl:w-[380px] shrink-0 overflow-hidden">
          <OrderSummaryPanel order={order} />
        </div>

        {/* 右ペイン：会計操作（残り全幅） */}
        <div className="flex-1 overflow-hidden">
          <BillPanel order={order} onClose={handleClose} />
        </div>
      </div>
    </div>
  )
}
