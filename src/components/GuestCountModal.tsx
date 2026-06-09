'use client'

import { useState } from 'react'
import type { Table } from '@/types'

interface Props {
  table: Table
  onConfirm: (numGuests: number) => void
  onCancel:  () => void
}

export default function GuestCountModal({ table, onConfirm, onCancel }: Props) {
  const [count, setCount] = useState(1)

  const adjust = (delta: number) =>
    setCount(c => Math.max(1, Math.min(table.capacity, c + delta)))

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-80 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">来店人数を入力</h2>
        <p className="text-sm text-gray-500 mb-6">
          テーブル <span className="font-semibold text-indigo-600">{table.name}</span>
          &nbsp;（定員 {table.capacity}名）
        </p>

        <div className="flex items-center justify-center gap-6 mb-8">
          <button
            onClick={() => adjust(-1)}
            disabled={count <= 1}
            className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 disabled:opacity-30
                       flex items-center justify-center text-xl font-bold transition-colors"
          >
            −
          </button>
          <span className="text-5xl font-bold text-gray-900 w-16 text-center tabular-nums">
            {count}
          </span>
          <button
            onClick={() => adjust(1)}
            disabled={count >= table.capacity}
            className="w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 disabled:opacity-30
                       flex items-center justify-center text-xl font-bold transition-colors"
          >
            ＋
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mb-6">名</p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-600
                       hover:bg-gray-50 font-medium transition-colors"
          >
            キャンセル
          </button>
          <button
            onClick={() => onConfirm(count)}
            className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-semibold
                       hover:bg-indigo-700 transition-colors"
          >
            注文開始
          </button>
        </div>
      </div>
    </div>
  )
}
