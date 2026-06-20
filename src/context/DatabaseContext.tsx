"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  Restaurant,
  User,
  MenuCategory,
  MenuItem,
  ItemModifier,
  Table,
  Order,
  OrderItem,
  OrderItemModifier,
  UserRole,
  TableStatus,
  OrderStatus,
  OrderItemStatus,
  CashSession,
  AuditLog,
} from "@/types/database";

// Auxiliar para generar IDs aleatorios simples
const generateId = () => Math.random().toString(36).substring(2, 11);

// Función criptográfica pura SHA-256 en JS sin dependencias para SSR e insecure contexts (HTTP)
const sha256 = (ascii: string): string => {
  const rightRotate = (value: number, amount: number) => {
    return (value >>> amount) | (value << (32 - amount));
  };
  
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  const lengthProperty = 'length';
  let i, j;
  const result = [];

  const words: number[] = [];
  const asciiLength = ascii[lengthProperty];
  
  const hash = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];

  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  const asciiBitLength = asciiLength * 8;
  
  const asciiBytes = [];
  for (i = 0; i < asciiLength; i++) {
    asciiBytes.push(ascii.charCodeAt(i));
  }
  asciiBytes.push(0x80);
  while ((asciiBytes.length * 8) % 512 !== 448) {
    asciiBytes.push(0x00);
  }
  for (i = 0; i < 8; i++) {
    asciiBytes.push((asciiBitLength >>> (56 - i * 8)) & 0xff);
  }

  for (i = 0; i < asciiBytes.length; i += 4) {
    words.push(
      (asciiBytes[i] << 24) |
      (asciiBytes[i + 1] << 16) |
      (asciiBytes[i + 2] << 8) |
      asciiBytes[i + 3]
    );
  }

  for (i = 0; i < words.length; i += 16) {
    const w = words.slice(i, i + 16);
    for (j = 16; j < 64; j++) {
      const s0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
      const s1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }

    let a = hash[0], b = hash[1], c = hash[2], d = hash[3], e = hash[4], f = hash[5], g = hash[6], h = hash[7];

    for (j = 0; j < 64; j++) {
      const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + k[j] + w[j]) | 0;
      const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    hash[0] = (hash[0] + a) | 0;
    hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0;
    hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0;
    hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0;
    hash[7] = (hash[7] + h) | 0;
  }

  for (i = 0; i < 8; i++) {
    let word = hash[i];
    if (word < 0) word += maxWord;
    result.push(word.toString(16).padStart(8, '0'));
  }

  return result.join('');
};

// Cifrado SHA-256 criptográfico seguro, compatible con localhost e insecure context (HTTP / IPs externas)
const hashPin = async (pin: string): Promise<string> => {
  if (typeof window === "undefined" || !window.crypto || !window.crypto.subtle) {
    return sha256(pin);
  }
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) {
    return sha256(pin);
  }
};

interface DatabaseContextType {
  restaurant: Restaurant;
  users: User[];
  menuCategories: MenuCategory[];
  menuItems: MenuItem[];
  itemModifiers: ItemModifier[];
  tables: Table[];
  orders: Order[];
  orderItems: OrderItem[];
  orderItemModifiers: OrderItemModifier[];
  
  // Autenticación activa
  currentUser: User | null;
  login: (pin: string) => Promise<User | null>;
  logout: () => void;

  // Acciones de Comandas (POS)
  createOrder: (
    tableId: string,
    items: {
      itemId: string;
      notes?: string;
      selectedModifiers: string[]; // ids de itemModifiers
    }[]
  ) => void;
  payOrder: (orderId: string) => void;
  setTableStatus: (tableId: string, status: TableStatus) => void;
  addTable: (tableNumber: string) => void;
  deleteTable: (id: string) => void;

  // Acciones de Preparación (KDS)
  updateOrderItemStatus: (orderItemId: string, status: OrderItemStatus) => void;
  cancelOrderItem: (orderItemId: string) => void;

  // Mantenimiento CRUD (Admin/Owner)
  addMenuItem: (
    item: Omit<MenuItem, "id" | "restaurant_id" | "created_at">,
    modifiers?: Omit<ItemModifier, "id" | "restaurant_id" | "item_id" | "created_at">[]
  ) => void;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  updateModifierAvailability: (id: string, isAvailable: boolean) => void;
  
  addCategory: (name: string) => string;
  updateCategory: (id: string, updates: Partial<MenuCategory>) => void;
  
  addUser: (name: string, role: UserRole, pin: string) => Promise<void>;
  updateUserPin: (userId: string, newPin: string) => Promise<void>;
  updateUser: (userId: string, updates: { name?: string; role?: UserRole; pin?: string }) => Promise<void>;
  deleteUser: (id: string) => void;

  // Herramienta de reset de base de datos
  resetDatabase: () => void;

  // Control de Tema Claro / Oscuro
  theme: "light" | "dark";
  toggleTheme: () => void;

  // Nuevas Acciones Caja, Auditoría y Concurrencia
  cashSessions: CashSession[];
  auditLogs: AuditLog[];
  openCashSession: (openingBalance: number) => void;
  closeCashSession: (closingBalance: number) => { expected: number; difference: number };
  logAuditAction: (
    performedBy: string,
    authorizedBy: string | null,
    actionType: "item_cancelled" | "order_refunded" | "price_modified" | "cash_drawer_opened_manually",
    details: any
  ) => void;
  lockTable: (tableId: string, userId: string) => void;
  unlockTable: (tableId: string) => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

const SEED_RESTAURANT: Restaurant = {
  id: "rest-piloto-001",
  name: "El Cafecito Piloto",
  subdomain: "cafecitopilot",
  is_active: true,
  created_at: new Date().toISOString(),
};

const SEED_USERS: User[] = [
  {
    id: "user-001",
    restaurant_id: SEED_RESTAURANT.id,
    name: "Marcos el Mesero",
    role: "waiter",
    pin_hash: "d17f25ecfbcc7857f7bebea469308be0b2580943e96d13a3ad98a13675c4bfc2", // PIN: 11111 pre-hasheado SHA-256
    created_at: new Date().toISOString(),
  },
  {
    id: "user-002",
    restaurant_id: SEED_RESTAURANT.id,
    name: "Chef Laura",
    role: "kitchen",
    pin_hash: "cc399d73903f06ee694032ab0538f05634ff7e1ce5e8e50ac330a871484f34cf", // PIN: 22222 pre-hasheado SHA-256
    created_at: new Date().toISOString(),
  },
  {
    id: "user-003",
    restaurant_id: SEED_RESTAURANT.id,
    name: "Admin Vikotech",
    role: "admin",
    pin_hash: "216e683ff0d2d25165b8bb7ba608c9a628ef299924ca49ab981ec7d2fecd6dad", // PIN: 33333 pre-hasheado SHA-256
    created_at: new Date().toISOString(),
  },
  {
    id: "user-004",
    restaurant_id: SEED_RESTAURANT.id,
    name: "Sonia la Propietaria",
    role: "owner",
    pin_hash: "e11d8cb94b54e0a2fd0e780f93dd51837fd39bf0c9b86f21e760d02a8550ddf7", // PIN: 44444 pre-hasheado SHA-256
    created_at: new Date().toISOString(),
  },
  {
    id: "user-005",
    restaurant_id: SEED_RESTAURANT.id,
    name: "Carlos el Cajero",
    role: "cashier",
    pin_hash: "c507a68f3093e885765257ed3f176c757aaf62bb4cbc2ef94b2e7da3406d9676", // PIN: 55555 pre-hasheado SHA-256
    created_at: new Date().toISOString(),
  },
];

const SEED_CATEGORIES: MenuCategory[] = [
  { id: "cat-001", restaurant_id: SEED_RESTAURANT.id, name: "Cafetería Caliente", is_active: true, created_at: new Date().toISOString() },
  { id: "cat-002", restaurant_id: SEED_RESTAURANT.id, name: "Bebidas Frías y Frappés", is_active: true, created_at: new Date().toISOString() },
  { id: "cat-003", restaurant_id: SEED_RESTAURANT.id, name: "Panadería y Postres", is_active: true, created_at: new Date().toISOString() },
  { id: "cat-004", restaurant_id: SEED_RESTAURANT.id, name: "Alimentos y Bocadillos", is_active: true, created_at: new Date().toISOString() },
];

const SEED_ITEMS: MenuItem[] = [
  // Cafetería Caliente
  { id: "item-101", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-001", name: "Café Americano", base_price: 2.50, is_available: true, created_at: new Date().toISOString() },
  { id: "item-102", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-001", name: "Capuccino Cremoso", base_price: 3.50, is_available: true, created_at: new Date().toISOString() },
  { id: "item-103", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-001", name: "Café Latte Arte", base_price: 3.80, is_available: true, created_at: new Date().toISOString() },
  
  // Bebidas Frías
  { id: "item-201", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-002", name: "Iced Caramel Macchiato", base_price: 4.20, is_available: true, created_at: new Date().toISOString() },
  { id: "item-202", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-002", name: "Frappé Mocha Tentación", base_price: 4.80, is_available: true, created_at: new Date().toISOString() },
  { id: "item-203", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-002", name: "Té Matcha Frío", base_price: 4.50, is_available: true, created_at: new Date().toISOString() },
  
  // Panadería
  { id: "item-301", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-003", name: "Croissant de Mantequilla", base_price: 2.80, is_available: true, created_at: new Date().toISOString() },
  { id: "item-302", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-003", name: "Cheesecake de Frutos Rojos", base_price: 4.20, is_available: true, created_at: new Date().toISOString() },
  { id: "item-303", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-003", name: "Muffin de Arándanos", base_price: 2.20, is_available: false, created_at: new Date().toISOString() }, // Agotado
  
  // Alimentos
  { id: "item-401", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-004", name: "Sandwich de Pavo y Queso", base_price: 6.50, is_available: true, created_at: new Date().toISOString() },
  { id: "item-402", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-004", name: "Bagel de Salmón Ahumado", base_price: 8.90, is_available: true, created_at: new Date().toISOString() },
  { id: "item-403", restaurant_id: SEED_RESTAURANT.id, category_id: "cat-004", name: "Panini Caprese", base_price: 5.80, is_available: true, created_at: new Date().toISOString() },
];

const SEED_MODIFIERS: ItemModifier[] = [
  // Modificadores de Capuccino (item-102)
  { id: "mod-001", restaurant_id: SEED_RESTAURANT.id, item_id: "item-102", modifier_name: "Leche de Almendras", extra_price: 0.50, created_at: new Date().toISOString() },
  { id: "mod-002", restaurant_id: SEED_RESTAURANT.id, item_id: "item-102", modifier_name: "Leche de Coco", extra_price: 0.50, created_at: new Date().toISOString() },
  { id: "mod-003", restaurant_id: SEED_RESTAURANT.id, item_id: "item-102", modifier_name: "Endulzante de Stevia", extra_price: 0.00, created_at: new Date().toISOString() },
  { id: "mod-004", restaurant_id: SEED_RESTAURANT.id, item_id: "item-102", modifier_name: "Sin Azúcar", extra_price: 0.00, created_at: new Date().toISOString() },

  // Modificadores de Café Latte (item-103)
  { id: "mod-005", restaurant_id: SEED_RESTAURANT.id, item_id: "item-103", modifier_name: "Leche Deslactosada", extra_price: 0.00, created_at: new Date().toISOString() },
  { id: "mod-006", restaurant_id: SEED_RESTAURANT.id, item_id: "item-103", modifier_name: "Leche de Soya", extra_price: 0.50, created_at: new Date().toISOString() },
  { id: "mod-007", restaurant_id: SEED_RESTAURANT.id, item_id: "item-103", modifier_name: "Sirope de Vainilla", extra_price: 0.75, created_at: new Date().toISOString() },

  // Modificadores de Bagel de Salmón (item-402)
  { id: "mod-008", restaurant_id: SEED_RESTAURANT.id, item_id: "item-402", modifier_name: "Extra Queso Crema", extra_price: 1.00, created_at: new Date().toISOString() },
  { id: "mod-009", restaurant_id: SEED_RESTAURANT.id, item_id: "item-402", modifier_name: "Sin Alcaparras", extra_price: 0.00, created_at: new Date().toISOString() },
];

const SEED_TABLES: Table[] = [
  { id: "table-001", restaurant_id: SEED_RESTAURANT.id, table_number: "Mesa 1", current_status: "empty", created_at: new Date().toISOString() },
  { id: "table-002", restaurant_id: SEED_RESTAURANT.id, table_number: "Mesa 2", current_status: "empty", created_at: new Date().toISOString() },
  { id: "table-003", restaurant_id: SEED_RESTAURANT.id, table_number: "Mesa 3", current_status: "empty", created_at: new Date().toISOString() },
  { id: "table-004", restaurant_id: SEED_RESTAURANT.id, table_number: "Mesa 4", current_status: "empty", created_at: new Date().toISOString() },
  { id: "table-005", restaurant_id: SEED_RESTAURANT.id, table_number: "Mesa 5", current_status: "empty", created_at: new Date().toISOString() },
  { id: "table-006", restaurant_id: SEED_RESTAURANT.id, table_number: "Barra 1", current_status: "empty", created_at: new Date().toISOString() },
];

// Comandas piloto iniciales vacías para iniciar virgen
const SEED_ORDERS: Order[] = [];

const SEED_ORDER_ITEMS: OrderItem[] = [];

const SEED_ORDER_ITEM_MODIFIERS: OrderItemModifier[] = [];

const getInitialData = <T,>(key: string, seed: T): T => {
  if (typeof window === "undefined") return seed;
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(seed)) {
        return Array.isArray(parsed) ? (parsed as unknown as T) : seed;
      }
      return parsed as unknown as T;
    }
    try { localStorage.setItem(key, JSON.stringify(seed)); } catch (err) {}
  } catch (e) {
    console.warn(`Error al leer clave ${key} de localStorage:`, e);
  }
  return seed;
};

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Carga inicial síncrona en el cliente para velocidad y fluidez instantánea
  const [users, setUsers] = useState<User[]>(() => getInitialData("vikotech_users", SEED_USERS));
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>(() => getInitialData("vikotech_categories", SEED_CATEGORIES));
  const [menuItems, setMenuItems] = useState<MenuItem[]>(() => getInitialData("vikotech_items", SEED_ITEMS));
  const [itemModifiers, setItemModifiers] = useState<ItemModifier[]>(() => getInitialData("vikotech_modifiers", SEED_MODIFIERS));
  const [tables, setTables] = useState<Table[]>(() => getInitialData("vikotech_tables", SEED_TABLES));
  const [orders, setOrders] = useState<Order[]>(() => getInitialData("vikotech_orders", SEED_ORDERS));
  const [orderItems, setOrderItems] = useState<OrderItem[]>(() => getInitialData("vikotech_order_items", SEED_ORDER_ITEMS));
  const [orderItemModifiers, setOrderItemModifiers] = useState<OrderItemModifier[]>(() => getInitialData("vikotech_order_item_modifiers", SEED_ORDER_ITEM_MODIFIERS));
  const [currentUser, setCurrentUser] = useState<User | null>(() => getInitialData("vikotech_current_user", null));
  const [cashSessions, setCashSessions] = useState<CashSession[]>(() => getInitialData("vikotech_cash_sessions", []));
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => getInitialData("vikotech_audit_logs", []));
  const [theme, setTheme] = useState<"light" | "dark">("dark"); // Por defecto oscurito acogedor

  const [hydrated, setHydrated] = useState(false);

  const updateDocumentTheme = (newTheme: "light" | "dark") => {
    if (typeof document !== "undefined") {
      if (newTheme === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.style.colorScheme = "dark";
      } else {
        document.documentElement.classList.remove("dark");
        document.documentElement.style.colorScheme = "light";
      }
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    try {
      localStorage.setItem("vikotech_theme", nextTheme);
    } catch (e) {
      console.warn("localStorage no disponible para guardar tema:", e);
    }
    updateDocumentTheme(nextTheme);
  };

  // Hidratar datos del localStorage (sólo para migraciones y bandera de hidratación)
  useEffect(() => {
    const waiterUser = users.find((u) => u.id === "user-001");
    const needs5DigitsReset = !waiterUser || waiterUser.pin_hash !== "d17f25ecfbcc7857f7bebea469308be0b2580943e96d13a3ad98a13675c4bfc2";
    
    if (needs5DigitsReset) {
      try {
        localStorage.setItem("vikotech_users", JSON.stringify(SEED_USERS));
        localStorage.setItem("vikotech_categories", JSON.stringify(SEED_CATEGORIES));
        localStorage.setItem("vikotech_items", JSON.stringify(SEED_ITEMS));
        localStorage.setItem("vikotech_modifiers", JSON.stringify(SEED_MODIFIERS));
        localStorage.setItem("vikotech_tables", JSON.stringify(SEED_TABLES));
        localStorage.setItem("vikotech_orders", JSON.stringify([]));
        localStorage.setItem("vikotech_order_items", JSON.stringify([]));
        localStorage.setItem("vikotech_order_item_modifiers", JSON.stringify([]));
        localStorage.setItem("vikotech_cash_sessions", JSON.stringify([]));
        localStorage.setItem("vikotech_audit_logs", JSON.stringify([]));
        localStorage.removeItem("vikotech_current_user");
      } catch (e) {}
      setUsers(SEED_USERS);
      setMenuCategories(SEED_CATEGORIES);
      setMenuItems(SEED_ITEMS);
      setItemModifiers(SEED_MODIFIERS);
      setTables(SEED_TABLES);
      setOrders([]);
      setOrderItems([]);
      setOrderItemModifiers([]);
      setCashSessions([]);
      setAuditLogs([]);
      setCurrentUser(null);
    }

    // Carga de tema de localStorage al montar
    try {
      const savedTheme = localStorage.getItem("vikotech_theme") as "light" | "dark" | null;
      if (savedTheme) {
        setTheme(savedTheme);
        updateDocumentTheme(savedTheme);
      } else {
        updateDocumentTheme("dark");
      }
    } catch (e) {
      updateDocumentTheme("dark");
    }

    setHydrated(true);
  }, []);

  // Sincronizar estados a localStorage al cambiar
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_users", JSON.stringify(users));
    } catch (e) {}
  }, [users, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_categories", JSON.stringify(menuCategories));
    } catch (e) {}
  }, [menuCategories, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_items", JSON.stringify(menuItems));
    } catch (e) {}
  }, [menuItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_modifiers", JSON.stringify(itemModifiers));
    } catch (e) {}
  }, [itemModifiers, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_tables", JSON.stringify(tables));
    } catch (e) {}
  }, [tables, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_orders", JSON.stringify(orders));
    } catch (e) {}
  }, [orders, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_order_items", JSON.stringify(orderItems));
    } catch (e) {}
  }, [orderItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_order_item_modifiers", JSON.stringify(orderItemModifiers));
    } catch (e) {}
  }, [orderItemModifiers, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_cash_sessions", JSON.stringify(cashSessions));
    } catch (e) {}
  }, [cashSessions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("vikotech_audit_logs", JSON.stringify(auditLogs));
    } catch (e) {}
  }, [auditLogs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (currentUser) {
        localStorage.setItem("vikotech_current_user", JSON.stringify(currentUser));
      } else {
        localStorage.removeItem("vikotech_current_user");
      }
    } catch (e) {}
  }, [currentUser, hydrated]);

  // Autenticación por PIN
  const login = async (pin: string): Promise<User | null> => {
    const hash = await hashPin(pin);
    const user = users.find((u) => u.pin_hash === hash);
    if (user) {
      setCurrentUser(user);
      try {
        localStorage.setItem("vikotech_current_user", JSON.stringify(user));
      } catch (e) {}
      return user;
    }
    return null;
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem("vikotech_current_user");
    } catch (e) {}
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  };

  // Crear una comanda (POS Mesero)
  const createOrder = (
    tableId: string,
    items: {
      itemId: string;
      notes?: string;
      selectedModifiers: string[];
    }[]
  ) => {
    const orderId = "ord-" + generateId();
    const restId = SEED_RESTAURANT.id;

    // Calcular montos
    let totalAcumulado = 0;
    const newOrderItems: OrderItem[] = [];
    const newOrderItemModifiers: OrderItemModifier[] = [];

    items.forEach((comandaItem) => {
      const dbItem = menuItems.find((mi) => mi.id === comandaItem.itemId);
      if (!dbItem) return;

      const orderItemId = "orditem-" + generateId();
      let itemTotal = dbItem.base_price;

      // Procesar modificadores
      comandaItem.selectedModifiers.forEach((modId) => {
        const dbMod = itemModifiers.find((m) => m.id === modId);
        if (!dbMod) return;

        itemTotal += dbMod.extra_price;

        newOrderItemModifiers.push({
          id: "orditemmod-" + generateId(),
          restaurant_id: restId,
          order_item_id: orderItemId,
          modifier_id: modId,
          price_at_sale: dbMod.extra_price,
          created_at: new Date().toISOString(),
        });
      });

      totalAcumulado += itemTotal;

      newOrderItems.push({
        id: orderItemId,
        restaurant_id: restId,
        order_id: orderId,
        item_id: comandaItem.itemId,
        notes: comandaItem.notes,
        status: "pending",
        created_at: new Date().toISOString(),
      });
    });

    const newOrder: Order = {
      id: orderId,
      restaurant_id: restId,
      table_id: tableId,
      waiter_id: currentUser ? currentUser.id : null,
      status: "open",
      total_amount: parseFloat(totalAcumulado.toFixed(2)),
      created_at: new Date().toISOString(),
    };

    // Actualizar estados
    setOrders((prev) => [newOrder, ...prev]);
    setOrderItems((prev) => [...newOrderItems, ...prev]);
    setOrderItemModifiers((prev) => [...newOrderItemModifiers, ...prev]);
    
    // Cambiar estado de mesa a Ocupada
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, current_status: "occupied" } : t))
    );
  };

  // Registrar el pago de la cuenta
  const payOrder = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    // Cambiar estado comanda a cobrado
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: "paid" } : o))
    );

    // Cambiar todos sus items pendientes a served
    setOrderItems((prev) =>
      prev.map((oi) => (oi.order_id === orderId ? { ...oi, status: "served" } : oi))
    );

    // Cambiar la mesa relacionada a limpia/vacía para su posterior servicio
    setTables((prev) =>
      prev.map((t) => (t.id === order.table_id ? { ...t, current_status: "empty" } : t))
    );
  };

  // Cambiar manualmente el estado de la mesa (por si se marca limpia)
  const setTableStatus = (tableId: string, status: TableStatus) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, current_status: status } : t))
    );
  };

  // Agregar y Borrar Mesas dinámicamente
  const addTable = (tableNumber: string) => {
    const newTable: Table = {
      id: "table-" + generateId(),
      restaurant_id: SEED_RESTAURANT.id,
      table_number: tableNumber,
      current_status: "empty",
      created_at: new Date().toISOString(),
    };
    setTables((prev) => [...prev, newTable]);
  };

  const deleteTable = (id: string) => {
    setTables((prev) => prev.filter((table) => table.id !== id));
  };

  // Actualizar estado de preparación (KDS)
  const updateOrderItemStatus = (orderItemId: string, status: OrderItemStatus) => {
    setOrderItems((prev) =>
      prev.map((oi) => (oi.id === orderItemId ? { ...oi, status } : oi))
    );

    // Disparar sonido táctil simulado si cambia a listo
    if (status === "ready" && typeof window !== "undefined") {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // Tono A5 agudo limpio
        gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.15); // Duración corta
      } catch (e) {}
    }
  };

  // Cancelar plato específico (prevención de merma y cobros erróneos)
  const cancelOrderItem = (orderItemId: string) => {
    const itemToCancel = orderItems.find((oi) => oi.id === orderItemId);
    if (!itemToCancel) return;

    // 1. Cambiar estado a cancelado
    setOrderItems((prev) =>
      prev.map((oi) => (oi.id === orderItemId ? { ...oi, status: "cancelled" } : oi))
    );

    // 2. Localizar orden
    const order = orders.find((o) => o.id === itemToCancel.order_id);
    if (!order) return;

    // 3. Calcular reembolso (precio base + modificadores del ítem cancelado)
    const dbItem = menuItems.find((mi) => mi.id === itemToCancel.item_id);
    if (!dbItem) return;

    let refundAmount = dbItem.base_price;

    const itemMods = orderItemModifiers.filter((oim) => oim.order_item_id === orderItemId);
    itemMods.forEach((oim) => {
      refundAmount += oim.price_at_sale;
    });

    // 4. Restar del total acumulado de la comanda
    setOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, total_amount: parseFloat(Math.max(0, o.total_amount - refundAmount).toFixed(2)) }
          : o
      )
    );
  };

  // CRUD de Platillos
  const addMenuItem = (
    item: Omit<MenuItem, "id" | "restaurant_id" | "created_at">,
    modifiers?: Omit<ItemModifier, "id" | "restaurant_id" | "item_id" | "created_at">[]
  ) => {
    const newItemId = "item-" + generateId();
    const newItem: MenuItem = {
      ...item,
      id: newItemId,
      restaurant_id: SEED_RESTAURANT.id,
      created_at: new Date().toISOString(),
    };
    
    setMenuItems((prev) => [...prev, newItem]);

    if (modifiers && modifiers.length > 0) {
      const newModifiers: ItemModifier[] = modifiers.map((mod) => ({
        id: "mod-" + generateId(),
        restaurant_id: SEED_RESTAURANT.id,
        item_id: newItemId,
        modifier_name: mod.modifier_name,
        extra_price: mod.extra_price,
        is_available: true,
        created_at: new Date().toISOString(),
      }));
      setItemModifiers((prev) => [...prev, ...newModifiers]);
    }
  };

  const updateMenuItem = (id: string, updates: Partial<MenuItem>) => {
    setMenuItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const deleteMenuItem = (id: string) => {
    setMenuItems((prev) => prev.filter((item) => item.id !== id));
    setItemModifiers((prev) => prev.filter((mod) => mod.item_id !== id));
  };

  const updateModifierAvailability = (id: string, isAvailable: boolean) => {
    setItemModifiers((prev) =>
      prev.map((mod) => (mod.id === id ? { ...mod, is_available: isAvailable } : mod))
    );
  };

  // CRUD Categorías
  const addCategory = (name: string): string => {
    const newCatId = "cat-" + generateId();
    const newCat: MenuCategory = {
      id: newCatId,
      restaurant_id: SEED_RESTAURANT.id,
      name,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    setMenuCategories((prev) => [...prev, newCat]);
    return newCatId;
  };

  const updateCategory = (id: string, updates: Partial<MenuCategory>) => {
    setMenuCategories((prev) =>
      prev.map((cat) => (cat.id === id ? { ...cat, ...updates } : cat))
    );
  };

  // CRUD Usuarios
  const addUser = async (name: string, role: UserRole, pin: string) => {
    const hashed = await hashPin(pin);
    const newUser: User = {
      id: "user-" + generateId(),
      restaurant_id: SEED_RESTAURANT.id,
      name,
      role,
      pin_hash: hashed,
      created_at: new Date().toISOString(),
    };
    setUsers((prev) => [...prev, newUser]);
  };

  const deleteUser = (id: string) => {
    setUsers((prev) => prev.filter((user) => user.id !== id));
  };

  const updateUserPin = async (userId: string, newPin: string) => {
    const hashed = await hashPin(newPin);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, pin_hash: hashed } : u))
    );
  };

  const updateUser = async (userId: string, updates: { name?: string; role?: UserRole; pin?: string }) => {
    let hashedPin: string | undefined;
    if (updates.pin) {
      hashedPin = await hashPin(updates.pin);
    }
    
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          return {
            ...u,
            name: updates.name ?? u.name,
            role: updates.role ?? u.role,
            pin_hash: hashedPin ?? u.pin_hash,
          };
        }
        return u;
      })
    );

    // Si se actualizó el usuario actualmente logueado, sincronizar su información
    setCurrentUser((current) => {
      if (current && current.id === userId) {
        const nextUser = {
          ...current,
          name: updates.name ?? current.name,
          role: updates.role ?? current.role,
          pin_hash: hashedPin ?? current.pin_hash,
        };
        try {
          localStorage.setItem("vikotech_current_user", JSON.stringify(nextUser));
        } catch (e) {}
        return nextUser;
      }
      return current;
    });
  };

  // Reset Completo
  const resetDatabase = () => {
    localStorage.removeItem("vikotech_users");
    localStorage.removeItem("vikotech_categories");
    localStorage.removeItem("vikotech_items");
    localStorage.removeItem("vikotech_modifiers");
    localStorage.removeItem("vikotech_tables");
    localStorage.removeItem("vikotech_orders");
    localStorage.removeItem("vikotech_order_items");
    localStorage.removeItem("vikotech_order_item_modifiers");
    localStorage.removeItem("vikotech_cash_sessions");
    localStorage.removeItem("vikotech_audit_logs");
    localStorage.removeItem("vikotech_current_user");

    setUsers(SEED_USERS);
    setMenuCategories(SEED_CATEGORIES);
    setMenuItems(SEED_ITEMS);
    setItemModifiers(SEED_MODIFIERS);
    setTables(SEED_TABLES);
    setOrders([]);
    setOrderItems([]);
    setOrderItemModifiers([]);
    setCashSessions([]);
    setAuditLogs([]);
    setCurrentUser(null);
  };

  // --- MÉTODOS DE CAJA ---
  const openCashSession = (openingBalance: number) => {
    const newSession: CashSession = {
      id: "session-" + generateId(),
      restaurant_id: SEED_RESTAURANT.id,
      opened_by: currentUser ? currentUser.id : "user-003",
      opening_balance: parseFloat(openingBalance.toFixed(2)),
      expected_balance: parseFloat(openingBalance.toFixed(2)),
      status: "open",
      opened_at: new Date().toISOString(),
    };
    setCashSessions((prev) => [newSession, ...prev]);
  };

  const closeCashSession = (closingBalance: number) => {
    const openSession = cashSessions.find((s) => s.status === "open");
    if (!openSession) {
      return { expected: 0, difference: 0 };
    }

    const sessionOrders = orders.filter(
      (o) =>
        o.status === "paid" &&
        new Date(o.created_at).getTime() >= new Date(openSession.opened_at).getTime()
    );
    const expectedSales = sessionOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const expected = parseFloat((openSession.opening_balance + expectedSales).toFixed(2));
    const difference = parseFloat((closingBalance - expected).toFixed(2));

    const categorySales: { [name: string]: number } = {};
    sessionOrders.forEach((o) => {
      const oItems = orderItems.filter((oi) => oi.order_id === o.id && oi.status !== "cancelled");
      oItems.forEach((oi) => {
        const dbItem = menuItems.find((mi) => mi.id === oi.item_id);
        if (dbItem) {
          const cat = menuCategories.find((c) => c.id === dbItem.category_id);
          const catName = cat ? cat.name : "Otros";
          categorySales[catName] = (categorySales[catName] || 0) + dbItem.base_price;
        }
      });
    });

    const zReport = {
      total_sales: expectedSales,
      sales_by_category: categorySales,
      opening_balance: openSession.opening_balance,
      closing_balance: closingBalance,
      difference: difference,
      tickets_count: sessionOrders.length,
    };

    setCashSessions((prev) =>
      prev.map((s) =>
        s.id === openSession.id
          ? {
              ...s,
              closed_by: currentUser ? currentUser.id : "user-003",
              closing_balance: closingBalance,
              expected_balance: expected,
              difference: difference,
              status: "closed",
              closed_at: new Date().toISOString(),
              z_report_data: zReport,
            }
          : s
      )
    );

    return { expected, difference };
  };

  // --- MÉTODOS DE AUDITORÍA ---
  const logAuditAction = (
    performedBy: string,
    authorizedBy: string | null,
    actionType: "item_cancelled" | "order_refunded" | "price_modified" | "cash_drawer_opened_manually",
    details: any
  ) => {
    const newLog: AuditLog = {
      id: "audit-" + generateId(),
      restaurant_id: SEED_RESTAURANT.id,
      performed_by: performedBy,
      authorized_by: authorizedBy,
      action_type: actionType,
      details,
      created_at: new Date().toISOString(),
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // --- MÉTODOS DE CONCURRENCIA ---
  const lockTable = (tableId: string, userId: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, locked_by: userId } : t))
    );
  };

  const unlockTable = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, locked_by: null } : t))
    );
  };

  return (
    <DatabaseContext.Provider
      value={{
        restaurant: SEED_RESTAURANT,
        users,
        menuCategories,
        menuItems,
        itemModifiers,
        tables,
        orders,
        orderItems,
        orderItemModifiers,
        currentUser,
        login,
        logout,
        createOrder,
        payOrder,
        setTableStatus,
        addTable,
        deleteTable,
        updateOrderItemStatus,
        cancelOrderItem,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        updateModifierAvailability,
        addCategory,
        updateCategory,
        addUser,
        updateUserPin,
        updateUser,
        deleteUser,
        resetDatabase,
        theme,
        toggleTheme,
        cashSessions,
        auditLogs,
        openCashSession,
        closeCashSession,
        logAuditAction,
        lockTable,
        unlockTable,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error("useDatabase debe ser usado dentro de un DatabaseProvider");
  }
  return context;
};
