'use client'

import { useState } from 'react'
import type { Order, PaymentMethod } from '@/types'
import { calcTaxBreakdown } from '@/lib/store'

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'cash', label: '現金',   icon: '💴' },
  { value: 'card', label: 'カード', icon: '💳' },
  { value: 'qr',   label: 'QR決済', icon: '📱' },
]

// インボイス用の店舗情報（本番では環境変数等から取得）
const STORE_INFO = {
  name:   'レストラン サンプル',
  address: '東京都千代田区1-1-1',
  tel:     '03-0000-0000',
  // 適格請求書発行事業者登録番号（T + 13桁）
  registrationNumber: 'T1234567890123',
}

interface Props {
  order: Order
  onConfirm: (method: PaymentMethod) => void
  onCancel:  () => void
}

export default function CheckoutModal({ order, onConfirm, onCancel }: Props) {
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const breakdown = calcTaxBreakdown(order.items)

  const handleConfirm = () => {
    onConfirm(method)
    // ブラウザ印刷ダイアログを開く
    setTimeout(() => window.print(), 100)
  }

  return (
    <>
      {/* モーダル */}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 print:hidden">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
          {/* ヘッダー */}
          <div className="bg-indigo-600 px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">会計</h2>
            <button onClick={onCancel} className="text-indigo-200 hover:text-white text-xl">✕</button>
          </div>

          <div className="p-6 space-y-5">
            {/* テーブル情報 */}
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span className="font-semibold text-gray-900 text-base">{order.tableName}</span>
              <span>{order.numGuests}名</span>
            </div>

            {/* 注文明細 */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500">注文明細</div>
              <div className="divide-y divide-gray-100 max-h-48 overflow-y-auto">
                {order.items.map(item => (
                  <div key={item.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                    <span className="text-gray-800">{item.menuName} × {item.quantity}</span>
                    <span className="font-medium tabular-nums">
                      ¥{(item.unitPrice * item.quantity).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 税額内訳（インボイス対応） */}
            <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
              {breakdown.standardBase > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>10%対象（税抜）</span>
                  <span className="tabular-nums">¥{breakdown.standardBase.toLocaleString()}</span>
                </div>
              )}
              {breakdown.standardTax > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>　消費税（10%）</span>
                  <span className="tabular-nums">¥{breakdown.standardTax.toLocaleString()}</span>
                </div>
              )}
              {breakdown.reducedBase > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>8%対象（税抜）</span>
                  <span className="tabular-nums">¥{breakdown.reducedBase.toLocaleString()}</span>
                </div>
              )}
              {breakdown.reducedTax > 0 && (
                <div className="flex justify-between text-gray-600">
                  <span>　消費税（8%）</span>
                  <span className="tabular-nums">¥{breakdown.reducedTax.toLocaleString()}</span>
                </div>
              )}
              <div className="border-t border-gray-300 pt-2 flex justify-between font-semibold text-gray-900 text-base">
                <span>合計（税込）</span>
                <span className="tabular-nums">¥{breakdown.total.toLocaleString()}</span>
              </div>
            </div>

            {/* 支払方法 */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">支払方法</p>
              <div className="flex gap-2">
                {PAYMENT_METHODS.map(pm => (
                  <button
                    key={pm.value}
                    onClick={() => setMethod(pm.value)}
                    className={`flex-1 py-2.5 rounded-xl border-2 text-sm font-medium transition-all
                      ${method === pm.value
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                  >
                    <span className="block text-lg">{pm.icon}</span>
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 確定ボタン */}
            <button
              onClick={handleConfirm}
              className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white
                         font-semibold text-base transition-colors"
            >
              会計確定・レシート発行
            </button>
          </div>
        </div>
      </div>

      {/* 印刷用レシート（画面上は非表示、printメディアで表示） */}
      <div id="receipt-print" className="hidden">
        <div className="text-center mb-4">
          <p className="font-bold text-lg">{STORE_INFO.name}</p>
          <p className="text-xs">{STORE_INFO.address}</p>
          <p className="text-xs">TEL: {STORE_INFO.tel}</p>
          <p className="text-xs mt-1">登録番号: {STORE_INFO.registrationNumber}</p>
        </div>

        <div className="border-t border-b border-dashed border-gray-400 py-2 mb-3 text-xs text-center">
          <p>テーブル: {order.tableName}　{order.numGuests}名</p>
          <p>{new Date().toLocaleString('ja-JP')}</p>
        </div>

        <table className="w-full text-xs mb-3">
          <tbody>
            {order.items.map(item => (
              <tr key={item.id}>
                <td>{item.menuName}</td>
                <td className="text-right">×{item.quantity}</td>
                <td className="text-right">¥{(item.unitPrice * item.quantity).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="border-t border-dashed border-gray-400 pt-2 text-xs space-y-1">
          {breakdown.standardBase > 0 && (
            <>
              <div className="flex justify-between">
                <span>10%対象（税抜）</span>
                <span>¥{breakdown.standardBase.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>　内消費税（10%）</span>
                <span>¥{breakdown.standardTax.toLocaleString()}</span>
              </div>
            </>
          )}
          {breakdown.reducedBase > 0 && (
            <>
              <div className="flex justify-between">
                <span>※8%対象（税抜）</span>
                <span>¥{breakdown.reducedBase.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>　内消費税（8%）</span>
                <span>¥{breakdown.reducedTax.toLocaleString()}</span>
              </div>
            </>
          )}
          <div className="flex justify-between font-bold text-sm pt-1 border-t border-dashed border-gray-400">
            <span>合計（税込）</span>
            <span>¥{breakdown.total.toLocaleString()}</span>
          </div>
        </div>

        <p className="text-center text-xs mt-4">ありがとうございました</p>
        <p className="text-center text-xs">またのご来店をお待ちしております</p>
      </div>
    </>
  )
}
