// マイグレーションSQLに対応した DB 行型定義
// Supabase CLI の `supabase gen types` で自動生成するものを手動で定義

export interface Database {
  public: {
    Views: {
      table_status: {
        Row: TableStatusRow
      }
    }
    Tables: {
      restaurant_tables: { Row: RestaurantTableRow; Insert: RestaurantTableInsert; Update: Partial<RestaurantTableInsert> }
      sessions:          { Row: SessionRow;          Insert: SessionInsert;         Update: Partial<SessionInsert> }
      order_items:       { Row: OrderItemRow;        Insert: OrderItemInsert;       Update: Partial<OrderItemInsert> }
      menu_categories:   { Row: MenuCategoryRow;     Insert: never;                 Update: never }
      menu_items:        { Row: MenuItemRow;         Insert: never;                 Update: never }
    }
    Functions: {
      close_session: {
        Args: { p_session_id: string }
        Returns: void
      }
    }
  }
}

// ─── table_status ビュー ─────────────────────────────────────
export interface TableStatusRow {
  id:            number
  name:          string
  capacity:      number
  section:       string
  status:        'empty' | 'occupied'
  session_id:    string | null
  opened_at:     string | null
  num_guests:    number | null
  current_total: number
}

// ─── restaurant_tables ───────────────────────────────────────
export interface RestaurantTableRow {
  id:         number
  name:       string
  capacity:   number
  section:    string
  is_active:  boolean
  created_at: string
}
export interface RestaurantTableInsert {
  id:        number
  name:      string
  capacity?: number
  section?:  string
  is_active?: boolean
}

// ─── sessions ────────────────────────────────────────────────
export interface SessionRow {
  id:           string
  table_id:     number
  status:       'open' | 'closed'
  opened_at:    string
  closed_at:    string | null
  total_amount: number | null
  num_guests:   number
  created_at:   string
}
export interface SessionInsert {
  table_id:   number
  num_guests: number
  status?:    'open' | 'closed'
}

// ─── order_items ─────────────────────────────────────────────
export interface OrderItemRow {
  id:           string
  session_id:   string
  menu_item_id: string
  item_name:    string
  unit_price:   number
  quantity:     number
  ordered_at:   string
  created_at:   string
}
export interface OrderItemInsert {
  session_id:   string
  menu_item_id: string
  item_name:    string
  unit_price:   number
  quantity:     number
}

// ─── menu_categories ─────────────────────────────────────────
export interface MenuCategoryRow {
  id:         string
  name:       string
  icon:       string | null
  sort_order: number
  is_active:  boolean
  created_at: string
}

// ─── menu_items ──────────────────────────────────────────────
export interface MenuItemRow {
  id:          string
  category_id: string
  name:        string
  price:       number
  description: string | null
  tax_type:    'standard' | 'reduced'
  is_active:   boolean
  sort_order:  number
  created_at:  string
  updated_at:  string
}
