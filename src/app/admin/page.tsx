'use client'

import Link from 'next/link'
import { useApp, calcTaxBreakdown } from '@/lib/store'

export default function AdminDashboard() {
  const { state } = useApp()

  const totalItems    = state.menuItems.length
  const totalCats     = state.menuCategories.length
  const totalTables   = state.tables.length
  const occupiedCount = state.tables.filter(t => t.status === 'occupied').length
  const todaySales    = Object.values(state.orders)
    .filter(o => o.status === 'closed')
    .reduce((s, o) => s + calcTaxBreakdown(o.items).total, 0)

  return (
    <div className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">管理ダッシュボード</h1>
      <p className="text-gray-400 text-sm mb-8">メニューとテーブルの設定を管理できます</p>

      {/* KPI */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <KpiCard icon="💰" label="本日の売上" value={`¥${todaySales.toLocaleString()}`} />
        <KpiCard icon="🔴" label="使用中テーブル" value={`${occupiedCount} / ${totalTables} 卓`} />
        <KpiCard icon="🍽️" label="メニュー数" value={`${totalItems} 品`} sub={`${totalCats} カテゴリ`} />
      </div>

      {/* ショートカット */}
      <div className="grid grid-cols-2 gap-4">
        <MenuCard
          href="/admin/menu"
          icon="🍽️"
          title="メニュー管理"
          desc="メニューの名前・価格の追加・変更・削除"
          color="bg-indigo-600"
        />
        <MenuCard
          href="/admin/tables"
          icon="🪑"
          title="テーブル管理"
          desc="テーブルの追加・名称・定員・エリアの変更"
          color="bg-violet-600"
        />
      </div>
    </div>
  )
}

function KpiCard({ icon, label, value, sub }: { icon: string; label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5">
      <div className="text-2xl mb-2">{icon}</div>
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

function MenuCard({ href, icon, title, desc, color }: {
  href: string; icon: string; title: string; desc: string; color: string
}) {
  return (
    <Link href={href} className={`${color} rounded-2xl p-6 text-white hover:opacity-90 transition-opacity block`}>
      <div className="text-3xl mb-3">{icon}</div>
      <p className="font-bold text-lg mb-1">{title}</p>
      <p className="text-white/70 text-sm">{desc}</p>
      <p className="text-white/50 text-sm mt-4">設定する →</p>
    </Link>
  )
}
