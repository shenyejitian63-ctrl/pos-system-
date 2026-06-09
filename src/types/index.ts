export type TableStatus = 'available' | 'occupied' | 'reserved'

// 標準税率(10%) or 軽減税率(8%)
// イートインは原則10%、テイクアウト飲食物は8% — メニューItemのtaxTypeはデフォルト値
// 将来的にテイクアウト対応時はOrderItemのtaxTypeを上書きする
export type TaxType = 'standard' | 'reduced'

export type PaymentMethod = 'cash' | 'card' | 'qr'
export type OrderStatus = 'open' | 'closed' | 'cancelled'

export interface Table {
  id: string
  name: string
  capacity: number
  status: TableStatus
  section: string
  currentOrderId?: string
}

export interface MenuCategory {
  id: string
  name: string
  displayOrder: number
}

export interface MenuItem {
  id: string
  categoryId: string
  name: string
  price: number      // 税抜価格
  taxType: TaxType
  isAvailable: boolean
}

export interface OrderItem {
  id: string
  menuItemId: string
  menuName: string   // スナップショット（価格改定時の影響を避ける）
  unitPrice: number  // スナップショット
  quantity: number
  taxType: TaxType   // スナップショット
  notes?: string
}

export interface Order {
  id: string
  tableId: string
  tableName: string
  numGuests: number
  startedAt: string   // ISO8601
  closedAt?: string
  items: OrderItem[]
  status: OrderStatus
}

export interface TaxBreakdown {
  standardBase: number   // 10%課税対象（税抜）
  standardTax: number    // 10%税額
  reducedBase: number    // 8%課税対象（税抜）
  reducedTax: number     // 8%税額
  subtotal: number       // 税抜合計
  total: number          // 税込合計
}
