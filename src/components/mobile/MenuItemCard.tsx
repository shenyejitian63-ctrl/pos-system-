'use client'

import type { MenuItem } from '@/types'

interface Props {
  item: MenuItem
  quantity: number
  onAdd: () => void
  onRemove: () => void
}

export default function MenuItemCard({ item, quantity, onAdd, onRemove }: Props) {
  const isOrdered = quantity > 0

  return (
    <div
      className={[
        'relative flex flex-col rounded-2xl border-2 transition-all duration-150 overflow-hidden',
        isOrdered
          ? 'border-indigo-400 bg-indigo-50'
          : 'border-gray-200 bg-white',
      ].join(' ')}
    >
      {/* 数量バッジ */}
      {isOrdered && (
        <span className="absolute top-2.5 right-2.5 min-w-[22px] h-[22px] px-1
                         bg-indigo-600 text-white text-xs font-bold rounded-full
                         flex items-center justify-center tabular-nums z-10">
          {quantity}
        </span>
      )}

      <div className="flex flex-col flex-1 p-3 gap-2">
        {/* 商品名 */}
        <p className="text-sm font-semibold text-gray-900 leading-snug pr-7 line-clamp-2">
          {item.name}
        </p>

        {/* 価格 */}
        <p className="text-base font-bold text-gray-900 tabular-nums mt-auto">
          ¥{item.price.toLocaleString()}
          <span className="text-xs font-normal text-gray-400 ml-1">
            {item.taxType === 'standard' ? '10%' : '※8%'}
          </span>
        </p>

        {/* ボタン行 */}
        <div className="flex items-center gap-2 mt-1">
          {isOrdered && (
            <button
              onClick={onRemove}
              aria-label="1つ減らす"
              className="w-9 h-9 rounded-xl bg-gray-100 active:bg-gray-200
                         flex items-center justify-center text-gray-600
                         text-lg font-bold transition-colors shrink-0"
            >
              −
            </button>
          )}
          <button
            onClick={onAdd}
            aria-label={`${item.name}を追加`}
            className="flex-1 h-9 rounded-xl bg-indigo-600 active:bg-indigo-700
                       text-white text-sm font-semibold transition-colors"
          >
            {isOrdered ? '追加' : '追加'}
          </button>
        </div>
      </div>
    </div>
  )
}
