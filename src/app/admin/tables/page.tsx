'use client'

import { useState } from 'react'
import { useApp } from '@/lib/store'
import type { Table } from '@/types'

type ModalState =
  | { mode: 'none' }
  | { mode: 'add' }
  | { mode: 'edit'; table: Table }

export default function AdminTablesPage() {
  const { state, addTable, updateTable, deleteTable } = useApp()
  const [modal, setModal] = useState<ModalState>({ mode: 'none' })
  const [filterSection, setFilterSection] = useState<string>('all')

  const sections = Array.from(new Set(state.tables.map(t => t.section).filter(Boolean))) as string[]
  const tables = [...state.tables]
    .filter(t => filterSection === 'all' || t.section === filterSection)
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'))

  const handleSave = (data: Omit<Table, 'id' | 'status' | 'currentOrderId'>) => {
    if (modal.mode === 'add') {
      addTable(data)
    } else if (modal.mode === 'edit') {
      updateTable(modal.table.id, data)
    }
    setModal({ mode: 'none' })
  }

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`「${name}」を削除しますか？`)) return
    deleteTable(id)
  }

  return (
    <div className="p-6 max-w-3xl">
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-lg font-bold text-gray-900">テーブル管理</h1>
          <p className="text-xs text-gray-400">{state.tables.length} 卓</p>
        </div>
        <button
          onClick={() => setModal({ mode: 'add' })}
          className="flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          + テーブルを追加
        </button>
      </div>

      {/* セクションフィルタ */}
      {sections.length > 0 && (
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            onClick={() => setFilterSection('all')}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterSection === 'all'
                ? 'bg-violet-100 text-violet-700'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            すべて
          </button>
          {sections.map(s => (
            <button
              key={s}
              onClick={() => setFilterSection(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filterSection === s
                  ? 'bg-violet-100 text-violet-700'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* テーブル一覧 */}
      <div className="space-y-2">
        {tables.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-gray-300">
            <p className="text-4xl mb-3">🪑</p>
            <p className="text-sm">テーブルがありません</p>
            <button
              onClick={() => setModal({ mode: 'add' })}
              className="mt-3 text-violet-600 text-sm font-medium hover:underline"
            >
              + 最初のテーブルを追加
            </button>
          </div>
        ) : (
          tables.map(table => (
            <TableRow
              key={table.id}
              table={table}
              onEdit={() => setModal({ mode: 'edit', table })}
              onDelete={() => handleDelete(table.id, table.name)}
            />
          ))
        )}
      </div>

      {/* モーダル */}
      {(modal.mode === 'add' || modal.mode === 'edit') && (
        <TableModal
          initial={modal.mode === 'edit' ? modal.table : undefined}
          existingSections={sections}
          onSave={handleSave}
          onClose={() => setModal({ mode: 'none' })}
        />
      )}
    </div>
  )
}

// ─── テーブル行 ───────────────────────────────────────────────

function TableRow({ table, onEdit, onDelete }: {
  table: Table
  onEdit: () => void
  onDelete: () => void
}) {
  const statusLabel = table.status === 'occupied' ? '使用中' : '空席'
  const statusColor = table.status === 'occupied' ? 'text-red-500 bg-red-50' : 'text-green-600 bg-green-50'

  return (
    <div className="flex items-center gap-4 bg-white rounded-2xl border border-gray-200 px-5 py-4 hover:border-violet-200 transition-colors group">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-gray-900">{table.name}</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor}`}>
            {statusLabel}
          </span>
        </div>
        <p className="text-xs text-gray-400 mt-0.5">
          {table.section && <span>{table.section} · </span>}
          定員 {table.capacity} 名
        </p>
      </div>
      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={onEdit}
          className="px-3 py-1.5 text-xs font-semibold text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors"
        >
          編集
        </button>
        <button
          onClick={onDelete}
          disabled={table.status === 'occupied'}
          className="px-3 py-1.5 text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          削除
        </button>
      </div>
    </div>
  )
}

// ─── テーブル追加・編集モーダル ───────────────────────────────

function TableModal({ initial, existingSections, onSave, onClose }: {
  initial?: Table
  existingSections: string[]
  onSave: (data: Omit<Table, 'id' | 'status' | 'currentOrderId'>) => void
  onClose: () => void
}) {
  const [name,     setName]     = useState(initial?.name     ?? '')
  const [capacity, setCapacity] = useState(String(initial?.capacity ?? '4'))
  const [section,  setSection]  = useState(initial?.section  ?? '')
  const [customSection, setCustomSection] = useState('')
  const [useCustom, setUseCustom] = useState(
    !!initial?.section && !existingSections.includes(initial.section)
  )

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const finalSection = useCustom ? customSection.trim() : section
    onSave({ name: name.trim(), capacity: parseInt(capacity, 10) || 4, section: finalSection })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-gray-900 mb-5">
          {initial ? 'テーブルを編集' : 'テーブルを追加'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">

          {/* テーブル名 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">テーブル名 *</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="例：1番テーブル、カウンター1"
              required
              className={inputCls}
            />
          </div>

          {/* 定員 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">定員（名）</label>
            <input
              type="number"
              min={1}
              max={99}
              value={capacity}
              onChange={e => setCapacity(e.target.value)}
              className={inputCls}
            />
          </div>

          {/* エリア */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">エリア</label>
            {existingSections.length > 0 && !useCustom ? (
              <div className="space-y-2">
                <select
                  value={section}
                  onChange={e => setSection(e.target.value)}
                  className={inputCls}
                >
                  <option value="">なし</option>
                  {existingSections.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setUseCustom(true)}
                  className="text-xs text-violet-600 hover:underline"
                >
                  + 新しいエリアを作成
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  value={useCustom ? customSection : section}
                  onChange={e => useCustom ? setCustomSection(e.target.value) : setSection(e.target.value)}
                  placeholder="例：テラス、個室、カウンター"
                  className={inputCls}
                />
                {existingSections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { setUseCustom(false); setCustomSection('') }}
                    className="text-xs text-violet-600 hover:underline"
                  >
                    ← 既存のエリアから選ぶ
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className={cancelBtnCls}>キャンセル</button>
            <button type="submit" className={saveBtnCls}>
              {initial ? '変更を保存' : '追加する'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const inputCls     = 'w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-colors'
const saveBtnCls   = 'flex-1 py-2.5 bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold rounded-xl transition-colors'
const cancelBtnCls = 'flex-1 py-2.5 border border-gray-300 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors'
