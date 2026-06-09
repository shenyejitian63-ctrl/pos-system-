'use client'

import { useState, useCallback, useMemo } from 'react'
import type { Order } from '@/types'
import { calcTaxBreakdown } from '@/lib/store'

// ─── 型定義 ────────────────────────────────────────────────────────────────

type BillMode = 'select' | 'single' | 'split'

interface SeatState {
  index:    number   // 1始まり
  received: string   // 入力中の預かり金文字列
  paid:     boolean  // チェックボックス
}

// ─── 割り勘計算ユーティリティ ─────────────────────────────────────────────

/**
 * 1人あたりの支払額を返す。端数は切り上げ（客に不足が出ないよう）。
 */
function calcAmountPerPerson(total: number, splitCount: number): number {
  return Math.ceil(total / splitCount)
}

/**
 * 受け取り金額からお釣りを返す。マイナスなら不足。
 */
function calcChange(received: number, amountDue: number): number {
  return received - amountDue
}

// ─── メインコンポーネント ─────────────────────────────────────────────────

interface Props {
  order:       Order
  onClose:     () => void   // テーブルクローズコールバック
}

export default function BillPanel({ order, onClose }: Props) {
  const [mode, setMode] = useState<BillMode>('select')

  const handleSelectMode = (m: BillMode) => setMode(m)
  const handleBack       = () => setMode('select')

  return (
    <div className="flex flex-col h-full bg-slate-900">

      {/* ── 上部タブ ── */}
      {mode !== 'select' && (
        <div className="shrink-0 flex items-center gap-3 px-6 py-4 border-b border-slate-700">
          <button
            onClick={handleBack}
            className="w-8 h-8 rounded-lg bg-slate-700 hover:bg-slate-600
                       flex items-center justify-center text-slate-300 text-lg transition-colors"
          >
            ‹
          </button>
          <span className="font-semibold text-white text-base">
            {mode === 'single' ? '一括会計' : '割り勘会計'}
          </span>
        </div>
      )}

      {/* ── コンテンツ ── */}
      <div className="flex-1 overflow-y-auto">
        {mode === 'select' && (
          <ModeSelectView onSelect={handleSelectMode} order={order} />
        )}
        {mode === 'single' && (
          <SingleBillView order={order} onClose={onClose} />
        )}
        {mode === 'split' && (
          <SplitBillView order={order} onClose={onClose} />
        )}
      </div>
    </div>
  )
}

// ─── 会計モード選択ビュー ─────────────────────────────────────────────────

function ModeSelectView({
  onSelect, order,
}: {
  onSelect: (m: BillMode) => void
  order:    Order
}) {
  const total = calcTaxBreakdown(order.items).total

  return (
    <div className="flex flex-col items-center justify-center h-full px-10 gap-8">
      <div className="text-center">
        <p className="text-slate-400 text-sm mb-2">お会計</p>
        <p className="text-5xl font-black text-emerald-400 tabular-nums">
          ¥{total.toLocaleString()}
        </p>
        <p className="text-slate-500 text-sm mt-2">（税込）</p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        <ModeButton
          icon="💴"
          title="一括会計"
          desc="1人・またはまとめてお支払い"
          onClick={() => onSelect('single')}
          color="indigo"
        />
        <ModeButton
          icon="👥"
          title="割り勘会計"
          desc="人数で均等割り。各自チェックで完了"
          onClick={() => onSelect('split')}
          color="violet"
        />
      </div>
    </div>
  )
}

function ModeButton({
  icon, title, desc, onClick, color,
}: {
  icon:  string
  title: string
  desc:  string
  onClick: () => void
  color: 'indigo' | 'violet'
}) {
  const colorCls = color === 'indigo'
    ? 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/40'
    : 'bg-violet-600 hover:bg-violet-500 shadow-violet-900/40'

  return (
    <button
      onClick={onClick}
      className={`w-full rounded-2xl px-6 py-5 text-left text-white
                  transition-all duration-150 shadow-lg active:scale-[0.98] ${colorCls}`}
    >
      <div className="flex items-center gap-4">
        <span className="text-3xl">{icon}</span>
        <div>
          <p className="font-bold text-lg leading-none">{title}</p>
          <p className="text-white/70 text-sm mt-1">{desc}</p>
        </div>
        <span className="ml-auto text-white/50 text-2xl">›</span>
      </div>
    </button>
  )
}

// ─── 一括会計ビュー ───────────────────────────────────────────────────────

function SingleBillView({ order, onClose }: { order: Order; onClose: () => void }) {
  const total               = calcTaxBreakdown(order.items).total
  const [received, setReceived] = useState('')
  const [confirmed, setConfirmed] = useState(false)

  const receivedNum = parseInt(received.replace(/,/g, ''), 10) || 0
  const change      = receivedNum >= total ? receivedNum - total : null
  const shortage    = receivedNum > 0 && receivedNum < total ? total - receivedNum : null

  // よく使う金額プリセット
  const presets = useMemo(() => {
    const candidates = [500, 1000, 2000, 5000, 10000, 50000]
    return candidates.filter(v => v >= total).slice(0, 4)
  }, [total])

  const handleConfirm = () => {
    setConfirmed(true)
    setTimeout(onClose, 1200)
  }

  if (confirmed) {
    return <ClosingAnimation label="会計完了！" />
  }

  return (
    <div className="px-8 py-6 space-y-6">
      {/* 合計 */}
      <AmountDisplay total={total} label="合計（税込）" />

      {/* プリセット */}
      {presets.length > 0 && (
        <div>
          <p className="text-slate-400 text-xs mb-2 font-medium">よく使う金額</p>
          <div className="flex flex-wrap gap-2">
            {presets.map(v => (
              <button
                key={v}
                onClick={() => setReceived(v.toLocaleString())}
                className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600
                           text-white text-sm font-semibold transition-colors"
              >
                ¥{v.toLocaleString()}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 預かり金入力 */}
      <div>
        <label className="text-slate-400 text-xs font-medium block mb-2">
          お預かり金額
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">
            ¥
          </span>
          <input
            type="number"
            inputMode="numeric"
            value={received}
            onChange={e => setReceived(e.target.value)}
            placeholder="0"
            className="w-full bg-slate-700 border-2 border-slate-600 focus:border-indigo-500
                       rounded-2xl pl-10 pr-4 py-4 text-white text-2xl font-bold
                       tabular-nums outline-none transition-colors"
          />
        </div>
      </div>

      {/* お釣り表示 */}
      <ChangeDisplay change={change} shortage={shortage} />

      {/* 確定ボタン */}
      <button
        onClick={handleConfirm}
        disabled={change === null}
        className="w-full py-5 rounded-2xl font-bold text-lg transition-all
                   bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700
                   disabled:text-slate-500 text-white shadow-lg shadow-emerald-900/30"
      >
        {change !== null
          ? `会計確定（お釣り ¥${change.toLocaleString()}）`
          : '預かり金を入力してください'}
      </button>
    </div>
  )
}

// ─── 割り勘会計ビュー ─────────────────────────────────────────────────────

const SPLIT_OPTIONS = [2, 3, 4, 5, 6, 7, 8, 9, 10]

function SplitBillView({ order, onClose }: { order: Order; onClose: () => void }) {
  const total                   = calcTaxBreakdown(order.items).total
  const [splitCount, setSplitCount] = useState(order.numGuests >= 2 ? order.numGuests : 2)
  const [seats, setSeats]       = useState<SeatState[]>([])
  const [phase, setPhase]       = useState<'config' | 'payment'>('config')
  const [closing, setClosing]   = useState(false)

  const amountPerPerson = useMemo(
    () => calcAmountPerPerson(total, splitCount),
    [total, splitCount]
  )

  // config → payment フェーズへ
  const handleStartPayment = () => {
    setSeats(
      Array.from({ length: splitCount }, (_, i) => ({
        index:    i + 1,
        received: '',
        paid:     false,
      }))
    )
    setPhase('payment')
  }

  // 各席の受け取り金額を更新
  const updateReceived = useCallback((index: number, value: string) => {
    setSeats(prev =>
      prev.map(s => s.index === index ? { ...s, received: value } : s)
    )
  }, [])

  // チェックボックス切り替え（受け取り金額が足りている場合のみ）
  const togglePaid = useCallback((index: number) => {
    setSeats(prev =>
      prev.map(s => {
        if (s.index !== index) return s
        const rec = parseInt(s.received.replace(/,/g, ''), 10) || 0
        // 未払い→支払済：受け取り金額が足りているか検証
        if (!s.paid && rec < amountPerPerson) return s
        return { ...s, paid: !s.paid }
      })
    )
  }, [amountPerPerson])

  // 全員支払い済みか
  const allPaid = seats.length > 0 && seats.every(s => s.paid)

  const handleClose = () => {
    setClosing(true)
    setTimeout(onClose, 1200)
  }

  if (closing) return <ClosingAnimation label="割り勘完了！" />

  // ── config フェーズ ──
  if (phase === 'config') {
    return (
      <div className="px-8 py-6 space-y-6">
        <AmountDisplay total={total} label="合計（税込）" />

        {/* 人数セレクター */}
        <div>
          <p className="text-slate-400 text-xs font-medium mb-3">割り勘人数</p>
          <div className="flex flex-wrap gap-2">
            {SPLIT_OPTIONS.map(n => (
              <button
                key={n}
                onClick={() => setSplitCount(n)}
                className={[
                  'w-12 h-12 rounded-xl text-base font-bold transition-all',
                  splitCount === n
                    ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/40'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600',
                ].join(' ')}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* 1人あたりプレビュー */}
        <div className="bg-slate-800 rounded-2xl px-6 py-5 border border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-sm">人数</span>
            <span className="text-white font-bold tabular-nums">{splitCount} 名</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-sm">合計</span>
            <span className="text-white font-bold tabular-nums">¥{total.toLocaleString()}</span>
          </div>
          <div className="pt-2 border-t border-slate-600 flex items-center justify-between">
            <span className="text-slate-300 font-semibold">1人あたり</span>
            <span className="text-violet-400 font-black text-2xl tabular-nums">
              ¥{amountPerPerson.toLocaleString()}
            </span>
          </div>
          {total % splitCount !== 0 && (
            <p className="text-slate-500 text-xs">
              ※ 端数切り上げ（{splitCount}名 × ¥{amountPerPerson.toLocaleString()} = ¥{(amountPerPerson * splitCount).toLocaleString()}）
            </p>
          )}
        </div>

        <button
          onClick={handleStartPayment}
          className="w-full py-5 rounded-2xl font-bold text-lg text-white
                     bg-violet-600 hover:bg-violet-500 transition-all
                     shadow-lg shadow-violet-900/30"
        >
          支払い開始 →
        </button>
      </div>
    )
  }

  // ── payment フェーズ ──
  return (
    <div className="px-6 py-4 space-y-3">
      {/* ヘッダー情報 */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <p className="text-slate-400 text-xs">1人あたり</p>
          <p className="text-violet-400 font-black text-2xl tabular-nums">
            ¥{amountPerPerson.toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-slate-400 text-xs">
            {seats.filter(s => s.paid).length} / {splitCount} 名完了
          </p>
          {/* プログレスバー */}
          <div className="w-32 h-2 bg-slate-700 rounded-full mt-1.5 overflow-hidden">
            <div
              className="h-full bg-violet-500 rounded-full transition-all duration-500"
              style={{ width: `${(seats.filter(s => s.paid).length / splitCount) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* 各席の行 */}
      <div className="space-y-2">
        {seats.map(seat => (
          <SeatPaymentRow
            key={seat.index}
            seat={seat}
            amountPerPerson={amountPerPerson}
            onUpdateReceived={updateReceived}
            onTogglePaid={togglePaid}
          />
        ))}
      </div>

      {/* 全員完了で会計確定ボタンを表示 */}
      {allPaid && (
        <div className="pt-2">
          <button
            onClick={handleClose}
            className="w-full py-5 rounded-2xl font-bold text-lg text-white
                       bg-emerald-600 hover:bg-emerald-500 transition-all
                       shadow-lg shadow-emerald-900/30
                       animate-in fade-in slide-in-from-bottom-2 duration-300"
          >
            ✅ 全員支払い完了 — テーブルを空席に戻す
          </button>
        </div>
      )}
    </div>
  )
}

// ─── 席ごとの支払い行 ─────────────────────────────────────────────────────

function SeatPaymentRow({
  seat, amountPerPerson, onUpdateReceived, onTogglePaid,
}: {
  seat:             SeatState
  amountPerPerson:  number
  onUpdateReceived: (index: number, value: string) => void
  onTogglePaid:     (index: number) => void
}) {
  const receivedNum = parseInt(seat.received.replace(/,/g, ''), 10) || 0
  const change      = seat.paid || receivedNum >= amountPerPerson
    ? receivedNum - amountPerPerson
    : null
  const canPay      = receivedNum >= amountPerPerson

  return (
    <div className={[
      'rounded-2xl border-2 px-5 py-4 transition-all duration-200',
      seat.paid
        ? 'bg-slate-800/40 border-emerald-700/50 opacity-60'
        : 'bg-slate-800 border-slate-700',
    ].join(' ')}>
      <div className="flex items-center gap-4">

        {/* 席番号 */}
        <div className={[
          'w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0',
          seat.paid
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-700 text-slate-300',
        ].join(' ')}>
          {seat.paid ? '✓' : seat.index}
        </div>

        {/* 預かり金入力 */}
        <div className="flex-1">
          <p className="text-slate-500 text-xs mb-1">
            {seat.index}番 — {seat.paid ? '支払い済み' : `¥${amountPerPerson.toLocaleString()} お預かり`}
          </p>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-bold">
              ¥
            </span>
            <input
              type="number"
              inputMode="numeric"
              value={seat.received}
              onChange={e => onUpdateReceived(seat.index, e.target.value)}
              disabled={seat.paid}
              placeholder={amountPerPerson.toString()}
              className={[
                'w-full rounded-xl pl-8 pr-3 py-2.5 font-bold tabular-nums text-base',
                'bg-slate-700 border border-slate-600 outline-none transition-colors',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                seat.paid
                  ? 'text-slate-400'
                  : 'text-white focus:border-violet-500',
              ].join(' ')}
            />
          </div>
        </div>

        {/* お釣り */}
        <div className="w-28 text-right shrink-0">
          {seat.paid ? (
            <p className="text-emerald-400 text-sm font-semibold">
              お釣り ¥{Math.max(0, receivedNum - amountPerPerson).toLocaleString()}
            </p>
          ) : change !== null ? (
            <div>
              <p className="text-slate-400 text-xs">お釣り</p>
              <p className={`font-bold text-lg tabular-nums ${change >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                {change >= 0 ? `¥${change.toLocaleString()}` : `−¥${Math.abs(change).toLocaleString()}`}
              </p>
              {change < 0 && (
                <p className="text-red-400 text-xs">不足</p>
              )}
            </div>
          ) : (
            <p className="text-slate-600 text-xs">金額を入力</p>
          )}
        </div>

        {/* チェックボックス（クリック可能トグル） */}
        <button
          onClick={() => onTogglePaid(seat.index)}
          disabled={!canPay && !seat.paid}
          aria-label={seat.paid ? '支払い済み解除' : '支払い済みにする'}
          className={[
            'w-10 h-10 rounded-xl border-2 flex items-center justify-center',
            'transition-all duration-150 shrink-0',
            seat.paid
              ? 'bg-emerald-600 border-emerald-500 text-white'
              : canPay
                ? 'border-violet-500 text-violet-400 hover:bg-violet-500/20'
                : 'border-slate-600 text-slate-600 cursor-not-allowed opacity-40',
          ].join(' ')}
        >
          {seat.paid ? (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}

// ─── 共通サブコンポーネント ───────────────────────────────────────────────

function AmountDisplay({ total, label }: { total: number; label: string }) {
  return (
    <div className="bg-slate-800 rounded-2xl px-6 py-5 text-center border border-slate-700">
      <p className="text-slate-400 text-sm mb-1">{label}</p>
      <p className="text-4xl font-black text-emerald-400 tabular-nums">
        ¥{total.toLocaleString()}
      </p>
    </div>
  )
}

function ChangeDisplay({
  change, shortage,
}: {
  change: number | null
  shortage: number | null
}) {
  if (change === null && shortage === null) return null

  if (shortage !== null) {
    return (
      <div className="bg-red-900/30 border border-red-700/50 rounded-2xl px-6 py-4 text-center">
        <p className="text-red-400 text-sm">不足</p>
        <p className="text-red-300 font-black text-3xl tabular-nums">
          ¥{shortage.toLocaleString()}
        </p>
      </div>
    )
  }

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl px-6 py-4 text-center">
      <p className="text-slate-400 text-sm">お釣り</p>
      <p className="text-yellow-400 font-black text-4xl tabular-nums">
        ¥{change!.toLocaleString()}
      </p>
    </div>
  )
}

function ClosingAnimation({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      <div className="text-6xl">✅</div>
      <p className="text-white font-bold text-2xl">{label}</p>
      <p className="text-slate-400 text-sm">テーブルを空席に戻しています…</p>
    </div>
  )
}
