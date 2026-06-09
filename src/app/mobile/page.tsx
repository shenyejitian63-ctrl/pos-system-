'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useApp, calcTaxBreakdown, formatElapsed } from '@/lib/store'
import type { Table } from '@/types'
import GuestCountModal from '@/components/GuestCountModal'

export default function MobileFloorPage() {
  const router = useRouter()
  const { state, openTable, getOrderByTableId } = useApp()
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)

  const sections = useMemo(
    () => Array.from(new Set(state.tables.map(t => t.section))),
    [state.tables]
  )

  const handleTableTap = (table: Table) => {
    if (table.status === 'occupied') {
      router.push(`/mobile/orders/${table.id}`)
    } else {
      setSelectedTable(table)
    }
  }

  const handleConfirmGuests = async (numGuests: number) => {
    if (!selectedTable) return
    await openTable(selectedTable.id, numGuests)
    setSelectedTable(null)
    router.push(`/mobile/orders/${selectedTable.id}`)
  }

  return (
    <div className="min-h-dvh bg-gray-50 flex flex-col">

      {/* ── ヘッダー ── */}
      <header className="shrink-0 bg-white border-b border-gray-200 px-4 py-4 safe-top">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-gray-900 text-lg leading-none">テーブル選択</h1>
            <p className="text-xs text-gray-400 mt-1">注文するテーブルをタップ</p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <StatusPill
              count={state.tables.filter(t => t.status === 'occupied').length}
              label="使用中"
              color="red"
            />
            <StatusPill
              count={state.tables.filter(t => t.status === 'available').length}
              label="空席"
              color="emerald"
            />
          </div>
        </div>
      </header>

      {/* ── テーブルリスト ── */}
      <main className="flex-1 overflow-y-auto px-4 py-5 space-y-8">
        {sections.map(section => {
          const tables = state.tables.filter(t => t.section === section)
          return (
            <section key={section}>
              {/* セクションラベル */}
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">
                  {section}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {tables.map(table => (
                  <TableCard
                    key={table.id}
                    table={table}
                    order={getOrderByTableId(table.id)}
                    onTap={() => handleTableTap(table)}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </main>

      {/* ── 来店人数モーダル ── */}
      {selectedTable && (
        <GuestCountModal
          table={selectedTable}
          onConfirm={handleConfirmGuests}
          onCancel={() => setSelectedTable(null)}
        />
      )}
    </div>
  )
}

// ─── テーブルカード ──────────────────────────────────────────

function TableCard({
  table,
  order,
  onTap,
}: {
  table: Table
  order: ReturnType<ReturnType<typeof useApp>['getOrderByTableId']>
  onTap: () => void
}) {
  const isOccupied = table.status === 'occupied'
  const total = order ? calcTaxBreakdown(order.items).total : 0

  return (
    <button
      onClick={onTap}
      className={[
        'w-full rounded-2xl border-2 p-4 text-left',
        'transition-all duration-150 active:scale-95 select-none',
        isOccupied
          ? 'bg-red-50 border-red-200'
          : 'bg-white border-gray-200',
      ].join(' ')}
    >
      {/* テーブル名 + バッジ */}
      <div className="flex items-start justify-between gap-1 mb-2">
        <span className="font-bold text-gray-900 text-xl leading-none">{table.name}</span>
        <span className={[
          'shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full',
          isOccupied
            ? 'bg-red-100 text-red-700'
            : 'bg-emerald-100 text-emerald-700',
        ].join(' ')}>
          {isOccupied ? '使用中' : '空席'}
        </span>
      </div>

      <p className="text-xs text-gray-400 mb-3">定員 {table.capacity}名</p>

      {/* 使用中の詳細 */}
      {isOccupied && order ? (
        <div className="space-y-1 pt-2 border-t border-red-100">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">{order.numGuests}名</span>
            <span className="text-xs text-gray-400">{formatElapsed(order.startedAt)}</span>
          </div>
          <p className="text-base font-bold text-red-700 tabular-nums">
            ¥{total.toLocaleString()}
          </p>
          <p className="text-xs text-gray-400">{order.items.length}品</p>
        </div>
      ) : (
        <div className="pt-2 border-t border-gray-100">
          <p className="text-xs text-gray-300">タップして注文開始</p>
        </div>
      )}
    </button>
  )
}

// ─── ステータスピル ──────────────────────────────────────────

function StatusPill({ count, label, color }: { count: number; label: string; color: 'red' | 'emerald' }) {
  const colors = {
    red:     'bg-red-50 text-red-700 border-red-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  }
  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${colors[color]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${color === 'red' ? 'bg-red-500' : 'bg-emerald-500'}`} />
      {count} {label}
    </div>
  )
}
