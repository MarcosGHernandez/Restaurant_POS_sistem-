// Estatus y Roles del Sistema
export type UserRole = "owner" | "admin" | "waiter" | "kitchen" | "cashier";
export type TableStatus = "empty" | "occupied" | "dirty";
export type OrderStatus = "open" | "paid" | "cancelled";
export type OrderItemStatus = "pending" | "preparing" | "ready" | "served" | "cancelled";

// 1. Restaurantes (Tenants)
export interface Restaurant {
  id: string;
  name: string;
  subdomain?: string;
  is_active: boolean;
  created_at: string;
}

// 2. Usuarios (Personal)
export interface User {
  id: string;
  restaurant_id: string;
  name: string;
  role: UserRole;
  pin_hash: string; // PIN simple de 4 dígitos
  email?: string;
  created_at: string;
}

// 3. Categorías de Menú
export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

// 4. Ítems del Menú
export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  base_price: number;
  is_available: boolean;
  created_at: string;
}

// 5. Modificadores de Ítems (Ingredientes extra, opciones)
export interface ItemModifier {
  id: string;
  restaurant_id: string;
  item_id: string;
  modifier_name: string;
  extra_price: number;
  is_available?: boolean;
  created_at: string;
}

// 6. Mesas
export interface Table {
  id: string;
  restaurant_id: string;
  table_number: string;
  current_status: TableStatus;
  locked_by?: string | null; // ID del usuario que tiene bloqueada la mesa
  created_at: string;
}

// 7. Órdenes (Comandas / Cuentas de Mesa)
export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  waiter_id: string | null;
  status: OrderStatus;
  total_amount: number;
  created_at: string;
}

// 8. Ítems de la Orden (Platos individuales comandados)
export interface OrderItem {
  id: string;
  restaurant_id: string;
  order_id: string;
  item_id: string;
  notes?: string;
  status: OrderItemStatus;
  created_at: string;
}

// 9. Modificadores Seleccionados para el Ítem de la Orden (Tabla Intermedia)
export interface OrderItemModifier {
  id: string;
  restaurant_id: string;
  order_item_id: string;
  modifier_id: string;
  price_at_sale: number;
  created_at: string;
}

// 10. Sesiones de Caja (Cortes X/Z)
export interface CashSession {
  id: string;
  restaurant_id: string;
  opened_by: string;
  closed_by?: string | null;
  opening_balance: number;
  expected_balance: number;
  closing_balance?: number | null;
  difference?: number;
  status: "open" | "closed";
  opened_at: string;
  closed_at?: string | null;
  z_report_data?: any;
}

// 11. Bitácora de Auditoría Antifraude
export interface AuditLog {
  id: string;
  restaurant_id: string;
  performed_by: string;
  authorized_by?: string | null;
  action_type: "item_cancelled" | "order_refunded" | "price_modified" | "cash_drawer_opened_manually";
  details: any;
  created_at: string;
}
