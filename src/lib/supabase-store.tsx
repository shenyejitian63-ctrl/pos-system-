'use client'

/**
 * Supabase バックエンド版 AppProvider
 *
 * 設計方針：
 *  - ローカル状態は useReducer で管理（楽観的更新で UI を即時反映）
 *  - DB 操作は非同期で Supabase に書き込み
 *  - Supabase Realtime で他クライアントの変更を受信 → SYNC_ALL で上書き
 *  - NEXT_PUBLIC_SUPABASE_URL 未設定時は mockData にフォールバック
 */

import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useMemo,
  useEffect,
  useRef,
} from 'react'
import type { Table, Order, OrderItem, MenuItem, MenuCategory, TaxBreakdown } from '@/types'
import { TABLES, MENU_CATEGORIES, MENU_ITEMS } from './mockData'
import { isSupabaseConfigured, createClient } from './supabase/client'
import type {
  TableStatusRow,
  SessionRow,
  SessionInsert,
  OrderItemRow,
  OrderItemInsert,
  MenuCategoryRow,
  MenuItemRow,
} from './supabase/database.types'

// ============================================================
// State / Action
// ============================================================

interface AppState {
  tables:         Table[]
  orders:         Record<string, Order>   // sessionId → Order
  menuCategories: MenuCategory[]
  menuItems:      MenuItem[]
  loading:        boolean
}

type Action =
  | { type: 'OPEN_TABLE';         tableId: string; numGuests: number; sessionId: string }
  | { type: 'ADD_ITEM';           orderId: string; menuItem: MenuItem }
  | { type: 'REMOVE_ITEM';        orderId: string; menuItemId: string }
  | { type: 'CLOSE_ORDER';        orderId: string; tableId: string }
  | { type: 'SYNC_ALL';           tables: Table[]; orders: Record<string, Order> }
  | { type: 'SET_MENU';           categories: MenuCategory[]; items: MenuItem[] }
  | { type: 'SET_LOADING';        loading: boolean }
  // ── 管理用アクション ──
  | { type: 'ADD_MENU_ITEM';      item: MenuItem }
  | { type: 'UPDATE_MENU_ITEM';   id: string; changes: Partial<MenuItem> }
  | { type: 'DELETE_MENU_ITEM';   id: string }
  | { type: 'ADD_CATEGORY';       category: MenuCategory }
  | { type: 'UPDATE_CATEGORY';    id: string; changes: Partial<MenuCategory> }
  | { type: 'DELETE_CATEGORY';    id: string }
  | { type: 'ADD_TABLE';          table: Table }
  | { type: 'UPDATE_TABLE';       id: string; changes: Partial<Table> }
  | { type: 'DELETE_TABLE';       id: string }

function uid(): string {
  return `tmp-${Math.random().toString(36).slice(2, 9)}`
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {

    case 'OPEN_TABLE': {
      const table = state.tables.find(t => t.id === action.tableId)
      if (!table) return state
      const newOrder: Order = {
        id:        action.sessionId,
        tableId:   action.tableId,
        tableName: table.name,
        numGuests: action.numGuests,
        startedAt: new Date().toISOString(),
        items:     [],
        status:    'open',
      }
      return {
        ...state,
        tables: state.tables.map(t =>
          t.id === action.tableId
            ? { ...t, status: 'occupied', currentOrderId: action.sessionId }
            : t
        ),
        orders: { ...state.orders, [action.sessionId]: newOrder },
      }
    }

    case 'ADD_ITEM': {
      const order = state.orders[action.orderId]
      if (!order) return state
      const existing = order.items.find(i => i.menuItemId === action.menuItem.id)
      const updatedItems: OrderItem[] = existing
        ? order.items.map(i =>
            i.menuItemId === action.menuItem.id
              ? { ...i, quantity: i.quantity + 1 }
              : i
          )
        : [
            ...order.items,
            {
              id:          uid(),
              menuItemId:  action.menuItem.id,
              menuName:    action.menuItem.name,
              unitPrice:   action.menuItem.price,
              quantity:    1,
              taxType:     action.menuItem.taxType,
            },
          ]
      return {
        ...state,
        orders: {
          ...state.orders,
          [action.orderId]: { ...order, items: updatedItems },
        },
      }
    }

    case 'REMOVE_ITEM': {
      const order = state.orders[action.orderId]
      if (!order) return state
      const existing = order.items.find(i => i.menuItemId === action.menuItemId)
      if (!existing) return state
      const updatedItems = existing.quantity > 1
        ? order.items.map(i =>
            i.menuItemId === action.menuItemId
              ? { ...i, quantity: i.quantity - 1 }
              : i
          )
        : order.items.filter(i => i.menuItemId !== action.menuItemId)
      return {
        ...state,
        orders: {
          ...state.orders,
          [action.orderId]: { ...order, items: updatedItems },
        },
      }
    }

    case 'CLOSE_ORDER': {
      return {
        ...state,
        tables: state.tables.map(t =>
          t.id === action.tableId
            ? { ...t, status: 'available', currentOrderId: undefined }
            : t
        ),
        orders: {
          ...state.orders,
          [action.orderId]: {
            ...state.orders[action.orderId],
            status:   'closed',
            closedAt: new Date().toISOString(),
          },
        },
      }
    }

    case 'SYNC_ALL': {
      return { ...state, tables: action.tables, orders: action.orders, loading: false }
    }

    case 'SET_MENU': {
      return { ...state, menuCategories: action.categories, menuItems: action.items }
    }

    case 'SET_LOADING': {
      return { ...state, loading: action.loading }
    }

    // ── 管理用 ──────────────────────────────────────────────

    case 'ADD_MENU_ITEM': {
      return { ...state, menuItems: [...state.menuItems, action.item] }
    }
    case 'UPDATE_MENU_ITEM': {
      return {
        ...state,
        menuItems: state.menuItems.map(i =>
          i.id === action.id ? { ...i, ...action.changes } : i
        ),
      }
    }
    case 'DELETE_MENU_ITEM': {
      return { ...state, menuItems: state.menuItems.filter(i => i.id !== action.id) }
    }

    case 'ADD_CATEGORY': {
      return { ...state, menuCategories: [...state.menuCategories, action.category] }
    }
    case 'UPDATE_CATEGORY': {
      return {
        ...state,
        menuCategories: state.menuCategories.map(c =>
          c.id === action.id ? { ...c, ...action.changes } : c
        ),
      }
    }
    case 'DELETE_CATEGORY': {
      return {
        ...state,
        menuCategories: state.menuCategories.filter(c => c.id !== action.id),
        menuItems:      state.menuItems.filter(i => i.categoryId !== action.id),
      }
    }

    case 'ADD_TABLE': {
      return { ...state, tables: [...state.tables, action.table] }
    }
    case 'UPDATE_TABLE': {
      return {
        ...state,
        tables: state.tables.map(t =>
          t.id === action.id ? { ...t, ...action.changes } : t
        ),
      }
    }
    case 'DELETE_TABLE': {
      return { ...state, tables: state.tables.filter(t => t.id !== action.id) }
    }

    default:
      return state
  }
}

// ============================================================
// DB → TypeScript マッパー
// ============================================================

function mapTable(row: TableStatusRow): Table {
  return {
    id:             row.id.toString(),
    name:           row.name,
    capacity:       row.capacity,
    section:        row.section,
    status:         row.status === 'occupied' ? 'occupied' : 'available',
    currentOrderId: row.session_id ?? undefined,
  }
}

function mapOrder(
  session: SessionRow,
  items:   OrderItemRow[],
  tableName: string,
  menuItems: MenuItem[],
): Order {
  return {
    id:        session.id,
    tableId:   session.table_id.toString(),
    tableName,
    numGuests: session.num_guests,
    startedAt: session.opened_at,
    closedAt:  session.closed_at ?? undefined,
    status:    session.status === 'open' ? 'open' : 'closed',
    items: items.map(i => {
      const menuItem = menuItems.find(m => m.id === i.menu_item_id)
      return {
        id:         i.id,
        menuItemId: i.menu_item_id,
        menuName:   i.item_name,
        unitPrice:  i.unit_price,
        quantity:   i.quantity,
        taxType:    menuItem?.taxType ?? 'standard',
      } satisfies OrderItem
    }),
  }
}

function mapMenuCategory(row: MenuCategoryRow): MenuCategory {
  return { id: row.id, name: row.name, displayOrder: row.sort_order }
}

function mapMenuItem(row: MenuItemRow): MenuItem {
  return {
    id:          row.id,
    categoryId:  row.category_id,
    name:        row.name,
    price:       row.price,
    taxType:     row.tax_type,
    isAvailable: row.is_active,
  }
}

// ============================================================
// Context
// ============================================================

interface AppContextValue {
  state:              AppState
  openTable:          (tableId: string, numGuests: number) => Promise<void>
  addItem:            (orderId: string, menuItem: MenuItem) => Promise<void>
  removeItem:         (orderId: string, menuItemId: string) => Promise<void>
  closeOrder:         (orderId: string, tableId: string) => Promise<void>
  cancelOrder:        (orderId: string, tableId: string) => void
  getOrderByTableId:  (tableId: string) => Order | undefined
  // 管理用
  addMenuItem:      (item: Omit<MenuItem, 'id'>) => void
  updateMenuItem:   (id: string, changes: Partial<MenuItem>) => void
  deleteMenuItem:   (id: string) => void
  addCategory:      (cat: Omit<MenuCategory, 'id'>) => void
  updateCategory:   (id: string, changes: Partial<MenuCategory>) => void
  deleteCategory:   (id: string) => void
  addTable:         (table: Omit<Table, 'id' | 'status' | 'currentOrderId'>) => void
  updateTable:      (id: string, changes: Partial<Table>) => void
  deleteTable:      (id: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

// ============================================================
// Provider
// ============================================================

const USE_SUPABASE = isSupabaseConfigured()

// localStorage から保存済みメニュー・テーブルを読み込む（モックモード用）
function loadPersistedMockState(): Pick<AppState, 'tables' | 'menuCategories' | 'menuItems'> {
  if (typeof window === 'undefined') {
    return { tables: TABLES, menuCategories: MENU_CATEGORIES, menuItems: MENU_ITEMS }
  }
  try {
    const saved = localStorage.getItem('pos-admin-data')
    if (saved) {
      const parsed = JSON.parse(saved)
      return {
        tables:         parsed.tables         ?? TABLES,
        menuCategories: parsed.menuCategories ?? MENU_CATEGORIES,
        menuItems:      parsed.menuItems       ?? MENU_ITEMS,
      }
    }
  } catch { /* 読み込み失敗時はデフォルトを使う */ }
  return { tables: TABLES, menuCategories: MENU_CATEGORIES, menuItems: MENU_ITEMS }
}

const mockInitialState: AppState = {
  ...loadPersistedMockState(),
  orders:  {},
  loading: false,
}

const supabaseInitialState: AppState = {
  tables:         [],
  orders:         {},
  menuCategories: [],
  menuItems:      [],
  loading:        true,
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(
    reducer,
    USE_SUPABASE ? supabaseInitialState : mockInitialState,
  )

  // メニューアイテムへの ref（非同期コールバック内で最新値を参照するため）
  const menuItemsRef = useRef<MenuItem[]>(state.menuItems)
  useEffect(() => { menuItemsRef.current = state.menuItems }, [state.menuItems])

  // 注文への ref（addItem/removeItem の非同期処理で使用）
  const ordersRef = useRef<Record<string, Order>>(state.orders)
  useEffect(() => { ordersRef.current = state.orders }, [state.orders])

  // モックモード：メニュー・テーブルを localStorage に保存
  useEffect(() => {
    if (USE_SUPABASE) return
    try {
      localStorage.setItem('pos-admin-data', JSON.stringify({
        tables:         state.tables,
        menuCategories: state.menuCategories,
        menuItems:      state.menuItems,
      }))
    } catch { /* QuotaExceededError 等を無視 */ }
  }, [state.tables, state.menuCategories, state.menuItems])

  // ──────────────────────────────────────────────────────────
  // Supabase からの全データ取得
  // ──────────────────────────────────────────────────────────
  const fetchAll = useCallback(async () => {
    if (!USE_SUPABASE) return
    const supabase = createClient()

    // テーブル一覧（ビュー）
    const { data: rawTableRows, error: tableErr } = await supabase
      .from('table_status')
      .select('*')

    if (tableErr) { console.error('[fetchAll] table_status:', tableErr); return }

    const tableRows = (rawTableRows ?? []) as TableStatusRow[]
    const tables = tableRows.map(mapTable)

    // アクティブなセッション ID
    const sessionIds = tableRows
      .filter(r => r.session_id !== null)
      .map(r => r.session_id as string)

    if (sessionIds.length === 0) {
      dispatch({ type: 'SYNC_ALL', tables, orders: {} })
      return
    }

    // セッション詳細
    const { data: rawSessions } = await supabase
      .from('sessions')
      .select('*')
      .in('id', sessionIds)
      .eq('status', 'open')

    // 注文明細
    const { data: rawOrderItems } = await supabase
      .from('order_items')
      .select('*')
      .in('session_id', sessionIds)
      .order('ordered_at', { ascending: true })

    const sessions   = (rawSessions   ?? []) as SessionRow[]
    const orderItems = (rawOrderItems ?? []) as OrderItemRow[]

    const orders: Record<string, Order> = {}
    for (const session of sessions) {
      const tableRow  = tableRows.find(r => r.session_id === session.id)
      const tableName = tableRow?.name ?? ''
      const items     = orderItems.filter(i => i.session_id === session.id)
      orders[session.id] = mapOrder(session, items, tableName, menuItemsRef.current)
    }

    dispatch({ type: 'SYNC_ALL', tables, orders })
  }, [])

  // ──────────────────────────────────────────────────────────
  // メニューデータ取得（初回のみ）
  // ──────────────────────────────────────────────────────────
  const fetchMenu = useCallback(async () => {
    if (!USE_SUPABASE) return
    const supabase = createClient()

    const [{ data: rawCats }, { data: rawItems }] = await Promise.all([
      supabase.from('menu_categories').select('*').eq('is_active', true).order('sort_order'),
      supabase.from('menu_items').select('*').eq('is_active', true).order('sort_order'),
    ])

    dispatch({
      type:       'SET_MENU',
      categories: ((rawCats ?? []) as MenuCategoryRow[]).map(mapMenuCategory),
      items:      ((rawItems ?? []) as MenuItemRow[]).map(mapMenuItem),
    })
  }, [])

  // ──────────────────────────────────────────────────────────
  // 初期ロード + Realtime 購読
  // ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!USE_SUPABASE) return

    let mounted = true

    ;(async () => {
      dispatch({ type: 'SET_LOADING', loading: true })
      await fetchMenu()
      await fetchAll()
      if (mounted) dispatch({ type: 'SET_LOADING', loading: false })
    })()

    const supabase = createClient()

    const channel = supabase
      .channel('pos-realtime')
      // sessions の変更 → テーブル状態とオーダーを再取得
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sessions' },
        () => { if (mounted) fetchAll() },
      )
      // order_items の変更 → 影響するセッションの注文だけ再取得
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'order_items' },
        async (payload) => {
          if (!mounted) return
          const sessionId: string | undefined =
            (payload.new as Record<string, unknown>)?.session_id as string ??
            (payload.old as Record<string, unknown>)?.session_id as string

          if (!sessionId) { fetchAll(); return }

          // セッション単位でオーダーアイテムを再取得して orders を更新
          const { data: rawItems } = await supabase
            .from('order_items')
            .select('*')
            .eq('session_id', sessionId)
            .order('ordered_at', { ascending: true })

          const items = (rawItems ?? []) as OrderItemRow[]

          const currentOrder = ordersRef.current[sessionId]
          if (!currentOrder) { fetchAll(); return }

          const updatedOrder: Order = {
            ...currentOrder,
            items: items.map(i => {
              const mi = menuItemsRef.current.find(m => m.id === i.menu_item_id)
              return {
                id:         i.id,
                menuItemId: i.menu_item_id,
                menuName:   i.item_name,
                unitPrice:  i.unit_price,
                quantity:   i.quantity,
                taxType:    mi?.taxType ?? 'standard',
              }
            }),
          }

          dispatch({
            type:   'SYNC_ALL',
            tables: state.tables,   // テーブル状態は変わらないので現状維持
            orders: { ...ordersRef.current, [sessionId]: updatedOrder },
          })
        },
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchAll, fetchMenu])

  // ──────────────────────────────────────────────────────────
  // ミューテーション
  // ──────────────────────────────────────────────────────────

  const openTable = useCallback(async (tableId: string, numGuests: number) => {
    if (!USE_SUPABASE) {
      // モック：既存ロジックと同じ
      const tempId = `ord-${uid()}`
      dispatch({ type: 'OPEN_TABLE', tableId, numGuests, sessionId: tempId })
      return
    }

    const supabase = createClient()
    const { data, error } = await supabase
      .from('sessions')
      .insert({ table_id: parseInt(tableId, 10), num_guests: numGuests } as SessionInsert)
      .select('id')
      .single()

    if (error) { console.error('[openTable]', error); return }

    // 楽観的更新
    const sessionId = (data as { id: string }).id
    dispatch({ type: 'OPEN_TABLE', tableId, numGuests, sessionId })
  }, [])

  const addItem = useCallback(async (orderId: string, menuItem: MenuItem) => {
    // 1. 楽観的更新（即時 UI 反映）
    dispatch({ type: 'ADD_ITEM', orderId, menuItem })

    if (!USE_SUPABASE) return

    // 2. Supabase に UPSERT（ユニーク制約 session_id+menu_item_id を利用）
    const supabase = createClient()
    const currentQty =
      ordersRef.current[orderId]?.items.find(i => i.menuItemId === menuItem.id)?.quantity ?? 0

    const { error } = await supabase
      .from('order_items')
      .upsert(
        {
          session_id:   orderId,
          menu_item_id: menuItem.id,
          item_name:    menuItem.name,
          unit_price:   menuItem.price,
          quantity:     currentQty + 1,   // 楽観的更新後の数量
        } as OrderItemInsert,
        { onConflict: 'session_id,menu_item_id' },
      )

    if (error) {
      console.error('[addItem]', error)
      // 失敗時はサーバーから正しい状態を再取得
      fetchAll()
    }
  }, [fetchAll])

  const removeItem = useCallback(async (orderId: string, menuItemId: string) => {
    dispatch({ type: 'REMOVE_ITEM', orderId, menuItemId })

    if (!USE_SUPABASE) return

    const supabase = createClient()
    const currentQty =
      ordersRef.current[orderId]?.items.find(i => i.menuItemId === menuItemId)?.quantity ?? 0

    if (currentQty <= 1) {
      // 行を削除
      const { error } = await supabase
        .from('order_items')
        .delete()
        .eq('session_id',   orderId)
        .eq('menu_item_id', menuItemId)
      if (error) { console.error('[removeItem delete]', error); fetchAll() }
    } else {
      // 数量を 1 減らす
      const { error } = await supabase
        .from('order_items')
        .update({ quantity: currentQty - 1 })
        .eq('session_id',   orderId)
        .eq('menu_item_id', menuItemId)
      if (error) { console.error('[removeItem update]', error); fetchAll() }
    }
  }, [fetchAll])

  const closeOrder = useCallback(async (orderId: string, tableId: string) => {
    dispatch({ type: 'CLOSE_ORDER', orderId, tableId })

    if (!USE_SUPABASE) return

    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).rpc('close_session', { p_session_id: orderId })
    if (error) { console.error('[closeOrder]', error); fetchAll() }
  }, [fetchAll])

  const cancelOrder = useCallback((orderId: string, tableId: string) => {
    dispatch({ type: 'CLOSE_ORDER', orderId, tableId })  // キャンセルも同様にクローズ扱い

    if (!USE_SUPABASE) return

    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(supabase as any).rpc('close_session', { p_session_id: orderId })
      .then(({ error }: { error: unknown }) => { if (error) console.error('[cancelOrder]', error) })
  }, [])

  const getOrderByTableId = useCallback(
    (tableId: string): Order | undefined => {
      const table = state.tables.find(t => t.id === tableId)
      if (!table?.currentOrderId) return undefined
      return state.orders[table.currentOrderId]
    },
    [state.tables, state.orders],
  )

  // ── 管理用メソッド ─────────────────────────────────────────

  const addMenuItem = useCallback((item: Omit<MenuItem, 'id'>) => {
    dispatch({ type: 'ADD_MENU_ITEM', item: { ...item, id: `mi-${uid()}` } })
  }, [])

  const updateMenuItem = useCallback((id: string, changes: Partial<MenuItem>) => {
    dispatch({ type: 'UPDATE_MENU_ITEM', id, changes })
  }, [])

  const deleteMenuItem = useCallback((id: string) => {
    dispatch({ type: 'DELETE_MENU_ITEM', id })
  }, [])

  const addCategory = useCallback((cat: Omit<MenuCategory, 'id'>) => {
    dispatch({ type: 'ADD_CATEGORY', category: { ...cat, id: `cat-${uid()}` } })
  }, [])

  const updateCategory = useCallback((id: string, changes: Partial<MenuCategory>) => {
    dispatch({ type: 'UPDATE_CATEGORY', id, changes })
  }, [])

  const deleteCategory = useCallback((id: string) => {
    dispatch({ type: 'DELETE_CATEGORY', id })
  }, [])

  const addTable = useCallback((table: Omit<Table, 'id' | 'status' | 'currentOrderId'>) => {
    const maxId = Math.max(0, ...state.tables.map(t => parseInt(t.id, 10) || 0))
    dispatch({
      type: 'ADD_TABLE',
      table: { ...table, id: String(maxId + 1), status: 'available' },
    })
  }, [state.tables])

  const updateTable = useCallback((id: string, changes: Partial<Table>) => {
    dispatch({ type: 'UPDATE_TABLE', id, changes })
  }, [])

  const deleteTable = useCallback((id: string) => {
    dispatch({ type: 'DELETE_TABLE', id })
  }, [])

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      openTable,
      addItem,
      removeItem,
      closeOrder,
      cancelOrder,
      getOrderByTableId,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addCategory,
      updateCategory,
      deleteCategory,
      addTable,
      updateTable,
      deleteTable,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, openTable, addItem, removeItem, closeOrder, cancelOrder, getOrderByTableId,
     addMenuItem, updateMenuItem, deleteMenuItem,
     addCategory, updateCategory, deleteCategory,
     addTable, updateTable, deleteTable],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
