'use client'

import { useState } from 'react'
import { useApp } from '@/lib/store'
import type { MenuItem, MenuCategory } from '@/types'

// ─── モーダルの型 ─────────────────────────────────────────────

type ModalState =
  | { mode: 'none' }
  | { mode: 'addItem';    categoryId: string }
  | { mode: 'editItem';   item: MenuItem }
  | { mode: 'addCat' }
  | { mode: 'editCat';    category: MenuCategory }

// ─── ページ ───────────────────────────────────────────────────

export default function AdminMenuPage() {
  const { state, addMenuItem, updateMenuItem, deleteMenuItem,
          addCategory, updateCategory, deleteCategory } = useApp()

  const [modal, setModal] = useState<ModalState>({ mode: 'none' })
  const [activeCatId, setActiveCatId] = useState<string | null>(
    state.menuCategories[0]?.id ?? null
  )

  const categories = [...state.menuCategories].sort((a, b) => a.displayOrder - b.displayOrder)
  const activeItems = state.menuItems
    .filter(i => i.categoryId === activeCatId)
    .sort((a, b) => a.name.localeCompare(b.name, 'ja'))

  // ── ハンドラ ──────────────────────────────────────────────

  const handleSaveItem = (data: Omit<MenuItem, 'id'>) => {
    if (modal.mode === 'addItem') {
      addMenuItem(data)
    } else if (modal.mode === 'editItem') {
      updateMenuItem(modal.item.id, data)
    }
    setModal({ mode: 'none' })
  }

  const handleDeleteItem = (id: string) => {
    if (!confirm('このメニューを削除しますか？')) return
    deleteMenuItem(id)
  }

  const handleSaveCat = (data: Omit<MenuCategory, 'id'>) => {
    if (modal.mode === 'addCat') {
      addCategory(data)
      setActiveCatId(null) // 新しいカテゴリを選択
    } else if (modal.mode === 'editCat') {
      updateCategory(modal.category.id, data)
    }
    setModal({ mode: 'none' })
  }

  const handleDeleteCat = (id: string) => {
    const count = state.menuItems.filter(i => i.categoryId === id).length
    if (!confirm(`このカテゴリ（メニュー ${count} 品）を削除しますか？`)) return
    deleteCategory(id)
    setActiveCatId(categories.find(c => c.id !== id)?.id ?? null)
  }

  return (
    <div className="flex h-screen overflow-hidden">

      {/* ── 左：カテゴリリスト ── */}
      <div className="w-48 shrink-0 bg-white border-r border-gray-200 flex flex-col">
        <div className="px-4 py-4 border-b border-gray-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">カテゴリ</span>
          <button
            onClick={() => setModal({ mode: 'addCat' })}
            className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg font-bold hover:bg-indigo-200 transition-colors"
          >+</button>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {categories.map(cat => (
            <div
              key={cat.id}
              className={[
                'flex items-center justify-between px-3 py-2.5 cursor-pointer group',
                activeCatId === cat.id ? 'bg-indigo-50' : 'hover:bg-gray-50',
              ].join(' ')}
              onClick={() => setActiveCatId(cat.id)}
            >
              <div className="min-w-0">
                <p className={`text-sm font-medium truncate ${activeCatId === cat.id ? 'text-indigo-700' : 'text-gray-800'}`}>
                  {cat.name}
                </p>
                <p className="text-xs text-gray-400">
                  {state.menuItems.filter(i => i.categoryId === cat.id).length} 品
                </p>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-1 shrink-0">
                <button
                  onClick={e => { e.stopPropagation(); setModal({ mode: 'editCat', category: cat }) }}
                  className="text-gray-400 hover:text-indigo-600 text-xs p-1"
                >✏️</button>
                <button
                  onClick={e => { e.stopPropagation(); handleDeleteCat(cat.id) }}
                  className="text-gray-400 hover:text-red-500 text-xs p-1"
                >🗑️</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 右：メニューアイテム一覧 ── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-white border-b border-gray-200 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              {categories.find(c => c.id === activeCatId)?.name ?? 'カテゴリを選択'}
            </h1>
            <p className="text-xs text-gray-400">{activeItems.length} 品</p>
          </div>
          {activeCatId && (
            <button
              onClick={() => setModal({ mode: 'addItem', categoryId: activeCatId })}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              + メニューを追加
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-300">
              <p className="text-4xl mb-3">🍽️</p>
              <p className="text-sm">まだメニューがありません</p>
              {activeCatId && (
                <button
                  onClick={() => setModal({ mode: 'addItem', categoryId: activeCatId })}
                  className="mt-3 text-indigo-600 text-sm font-medium hover:underline"
                >
                  + 最初のメニューを追加
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-w-2xl">
              {activeItems.map(item => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onEdit={() => setModal({ mode: 'editItem', item })}
                  onDelete={() => handleDeleteItem(item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── モーダル ── */}
      {(modal.mode === 'addItem' || modal.mode === 'editItem') && (
        <ItemModal
          categoryId={modal.mode === 'addItem' ? modal.categoryId : modal.item.categoryId}
          initial={modal.mode === 'editItem' ? modal.item : undefined}
          categories={categories}
          onSave={handleSaveItem}
          onClose={() => setModal({ mode: 'none' })}
        />
      )}
      {(modal.mode === 'addCat' || modal.mode === 'editCat') && (
        <CategoryModal
          initial={modal.mode === 'editCat' ? modal.category : undefined}
          nextOrder={Math.max(0, ...categories.map(c => c.displayOrder)) + 1}
          onSave={handleSaveCat}
          onClose={() => setModal({ mode: 'none' })}
        />
      )}
    </div>
  )
}

// ─── メニューアイテム行 ────────────────────────────────────────

function ItemRow({ item, onEdit, onDelete }: {
  item: MenuItem
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-2xl border border-gray-200 px-5 py-4 hover:border-indigo-200 transition-colors group">
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-900 truncate">{item.name}</p>
        <p className="text-xs text-gray-400 mt-0.5">
          税{item.taxType === 'standard' ? '10%' : '8%（軽減）'} ·
          {item.isAvailable ? ' 販売中' : ' 販売停止'}
        </p>
      </div>
      <p className="font-bold text-gray-900 tabular-nums text-lg shrink-0">
        ¥{item.price.toLocaleString()}
      </p>
      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={onEdit}
          className="px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
        >
          編集
        </button>
        <button
          onClick={onDelete}
          className="px-3 py-1.5 text-xs font-semibold text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
        >
          削除
        </button>
      </div>
    </div>
  )
}

// ─── メニュー追加・編集モーダル ────────────────────────────────

function ItemModal({ categoryId, initial, categories, onSave, onClose }: {
  categoryId: string
  initial?: MenuItem
  categories: MenuCategory[]
  onSave: (data: Omit<MenuItem, 'id'>) => void
  onClose: () => void
}) {
  const [name,      setName]      = useState(initial?.name        ?? '')
  const [price,     setPrice]     = useState(String(initial?.price ?? ''))
  const [catId,     setCatId]     = useState(initial?.categoryId  ?? categoryId)
  const [taxType,   setTaxType]   = useState<'standard' | 'reduced'>(initial?.taxType ?? 'standard')
  const [available, setAvailable] = useState(initial?.isAvailable ?? true)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !price) return
    onSave({ name: name.trim(), price: parseInt(price, 10), categoryId: catId, taxType, isAvailable: available })
  }

  return (
    <ModalOverlay onClose={onClose}>
      <h2 className="text-lg font-bold text-gray-900 mb-5">
        {initial ? 'メニューを編集' : 'メニューを追加'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">

        {/* 名前 */}
        <Field label="メニュー名 *">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="例：生ビール"
            required
            className={inputCls}
          />
        </Field>

        {/* 価格 */}
        <Field label="価格（税抜・円）*">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">¥</span>
            <input
              type="number"
              min={0}
              value={price}
              onChange={e => setPrice(e.target.value)}
              placeholder="500"
              required
              className={`${inputCls} pl-8`}
            />
          </div>
        </Field>

        {/* カテゴリ */}
        <Field label="カテゴリ">
          <select value={catId} onChange={e => setCatId(e.target.value)} className={inputCls}>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>

        {/* 税率 */}
        <Field label="税率">
          <div className="flex gap-3">
            {(['standard', 'reduced'] as const).map(t => (
              <label key={t} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="taxType"
                  value={t}
                  checked={taxType === t}
                  onChange={() => setTaxType(t)}
                  className="accent-indigo-600"
                />
                <span className="text-sm text-gray-700">
                  {t === 'standard' ? '10%（標準）' : '8%（軽減税率）'}
                </span>
              </label>
            ))}
          </div>
        </Field>

        {/* 販売状態 */}
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={available}
            onChange={e => setAvailable(e.target.checked)}
            className="w-4 h-4 accent-indigo-600"
          />
          <span className="text-sm text-gray-700 font-medium">販売中</span>
        </label>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className={cancelBtnCls}>キャンセル</button>
          <button type="submit" className={saveBtnCls}>
            {initial ? '変更を保存' : '追加する'}
          </button>
        </div>
      </form>
    </ModalOverlay>
  )
}

// ─── カテゴリ追加・編集モーダル ───────────────────────────────

function CategoryModal({ initial, nextOrder, onSave, onClose }: {
  initial?: MenuCategory
  nextOrder: number
  onSave: (data: Omit<MenuCategory, 'id'>) => void
  onClose: () => void
}) {
  const [name,  setName]  = useState(initial?.name         ?? '')
  const [order, setOrder] = useState(String(initial?.displayOrder ?? nextOrder))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({ name: name.trim(), displayOrder: parseInt(order, 10) || nextOrder })
  }

  return (
    <ModalOverlay onClose={onClose}>
      <h2 className="text-lg font-bold text-gray-900 mb-5">
        {initial ? 'カテゴリを編集' : 'カテゴリを追加'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="カテゴリ名 *">
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="例：ドリンク"
            required
            className={inputCls}
          />
        </Field>
        <Field label="表示順">
          <input
            type="number"
            min={1}
            value={order}
            onChange={e => setOrder(e.target.value)}
            className={inputCls}
          />
        </Field>
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className={cancelBtnCls}>キャンセル</button>
          <button type="submit" className={saveBtnCls}>{initial ? '保存' : '追加'}</button>
        </div>
      </form>
    </ModalOverlay>
  )
}

// ─── 共通 UI パーツ ───────────────────────────────────────────

function ModalOverlay({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6"
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
      {children}
    </div>
  )
}

const inputCls     = 'w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors'
const saveBtnCls   = 'flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors'
const cancelBtnCls = 'flex-1 py-2.5 border border-gray-300 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors'
