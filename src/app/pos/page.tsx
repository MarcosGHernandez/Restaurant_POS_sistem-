"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/context/DatabaseContext";
import { MenuItem, Table, Order, ItemModifier } from "@/types/database";
import { ArrowLeft, LogOut, Check, ShoppingBag, Plus, Sparkles, User, Coffee, HelpCircle, Utensils, AlertCircle, Sun, Moon, DollarSign } from "lucide-react";
import { AuthModal } from "../components/AuthModal";

export default function POSPage() {
  const router = useRouter();
  const {
    restaurant,
    currentUser,
    logout,
    tables,
    menuCategories,
    menuItems,
    itemModifiers,
    orders,
    orderItems,
    orderItemModifiers,
    createOrder,
    payOrder,
    setTableStatus,
    cancelOrderItem,
    logAuditAction,
    theme,
    toggleTheme,
    cashSessions,
    openCashSession,
    lockTable,
    unlockTable,
    users
  } = useDatabase();

  // Estados del Flujo de Usuario
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [isOrdering, setIsOrdering] = useState<boolean>(false);
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [cart, setCart] = useState<{
    item: MenuItem;
    quantity: number;
    notes: string;
    modifiers: ItemModifier[];
  }[]>([]);

  // Estado del Modal de Modificadores
  const [modifyingItem, setModifyingItem] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<ItemModifier[]>([]);
  const [itemNotes, setItemNotes] = useState<string>("");
  
  // Estado para Autorización de Cancelación
  const [cancellingOrderItemId, setCancellingOrderItemId] = useState<string | null>(null);

  // Estado para la Apertura de Caja
  const [openingBalanceInput, setOpeningBalanceInput] = useState<string>("");

  // Estado para controlar la pestaña activa en la toma de comanda en móviles
  const [activeOrderingTab, setActiveOrderingTab] = useState<"menu" | "cart">("menu");

  const handleLogOut = () => {
    logout();
    router.push("/");
  };

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Redirigir al Login si no hay usuario o al módulo correcto según su rol (RBAC)
  useEffect(() => {
    if (!isMounted) return;
    if (!currentUser) {
      router.push("/");
      return;
    }
    // Si es del rol de cocina, no tiene permisos en POS, redirigir de inmediato a KDS
    if (currentUser.role === "kitchen") {
      router.push("/kds");
    }
  }, [currentUser, isMounted]);

  // Inicializar categoría activa
  useEffect(() => {
    if (menuCategories.length > 0 && !activeCategory) {
      setActiveCategory(menuCategories[0].id);
    }
  }, [menuCategories, activeCategory]);

  if (!isMounted) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!currentUser || currentUser.role === "kitchen") {
    return null;
  }

  const isCashOpen = cashSessions.some((s) => s.status === "open");

  if (!isCashOpen) {
    return (
      <div className="min-h-screen bg-black/60 dark:bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-card border border-card-border rounded-[2.5rem] p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between select-none">
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-background border border-border rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xs">
              <ShoppingBag className="w-6 h-6 text-ring" />
            </div>
            <h2 className="text-base font-black uppercase tracking-widest text-foreground font-serif">Apertura de Caja Obligatoria</h2>
            <p className="text-[10px] text-foreground/50 mt-1.5 max-w-[250px] mx-auto leading-normal">
              La terminal de punto de venta se encuentra bloqueada. Por favor, declare el fondo de caja inicial para iniciar el turno.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const val = parseFloat(openingBalanceInput);
              if (isNaN(val) || val < 0) {
                alert("Por favor ingrese un fondo de caja válido.");
                return;
              }
              openCashSession(val);
              setOpeningBalanceInput("");
            }}
            className="space-y-4"
          >
            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-foreground/45 flex items-center gap-1.5 justify-center">
                <DollarSign className="w-3.5 h-3.5" />
                Fondo Inicial ($ MXN)
              </label>
              <input
                type="number"
                step="0.01"
                required
                autoFocus
                value={openingBalanceInput}
                onChange={(e) => setOpeningBalanceInput(e.target.value)}
                placeholder="Ej: 1000.00"
                className="w-full bg-background border border-border rounded-2xl p-4 text-center font-mono text-lg text-foreground placeholder-foreground/20 focus:outline-none focus:border-ring transition-all"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleLogOut}
                className="touch-target flex-1 bg-background hover:bg-card border border-card-border text-foreground font-bold rounded-2xl text-xs transition-all active:scale-95 py-3 uppercase tracking-wider"
              >
                Cerrar Sesión
              </button>
              <button
                type="submit"
                className="touch-target flex-1 bg-sage-600 hover:bg-sage-700 text-white font-bold rounded-2xl text-xs shadow-xs transition-all active:scale-95 py-3 uppercase tracking-wider"
              >
                Abrir Caja
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Obtener orden activa de una mesa
  const getActiveOrderForTable = (tableId: string): Order | undefined => {
    return orders.find((o) => o.table_id === tableId && o.status === "open");
  };

  // Obtener ítems de la orden activa
  const getOrderItemsForOrder = (orderId: string) => {
    return orderItems
      .filter((oi) => oi.order_id === orderId)
      .map((oi) => {
        const item = menuItems.find((mi) => mi.id === oi.item_id);
        const mods = orderItemModifiers
          .filter((oim) => oim.order_item_id === oi.id)
          .map((oim) => itemModifiers.find((im) => im.id === oim.modifier_id))
          .filter(Boolean) as ItemModifier[];

        return {
          ...oi,
          item,
          modifiers: mods
        };
      });
  };

  const handleTableClick = (table: Table) => {
    // Control de concurrencia: Verificar si está bloqueada por otro mesero
    if (table.locked_by && table.locked_by !== currentUser.id) {
      const lockingUser = users.find((u) => u.id === table.locked_by);
      alert(`⚠️ Mesa bloqueada. Está siendo editada en otro dispositivo por ${lockingUser?.name || "otro mesero"}.`);
      return;
    }

    // Lockear mesa localmente en la base de datos simulada
    lockTable(table.id, currentUser.id);

    setSelectedTable(table);
    setActiveOrderingTab("menu");
    if (table.current_status === "empty") {
      setIsOrdering(true);
      setCart([]);
    } else {
      setIsOrdering(false);
    }
  };

  const handleBackToTables = () => {
    if (selectedTable) {
      unlockTable(selectedTable.id);
    }
    setSelectedTable(null);
    setIsOrdering(false);
    setActiveOrderingTab("menu");
    setCart([]);
  };

  const handleOpenModifierModal = (item: MenuItem) => {
    if (!item.is_available) return;
    setModifyingItem(item);
    setSelectedModifiers([]);
    setItemNotes("");
  };

  const handleCloseModifierModal = () => {
    setModifyingItem(null);
    setSelectedModifiers([]);
    setItemNotes("");
  };

  const handleToggleModifier = (modifier: ItemModifier) => {
    if (selectedModifiers.find((m) => m.id === modifier.id)) {
      setSelectedModifiers(selectedModifiers.filter((m) => m.id !== modifier.id));
    } else {
      setSelectedModifiers([...selectedModifiers, modifier]);
    }
  };

  const handleAddToCart = () => {
    if (!modifyingItem) return;

    const isSameModifiers = (a: ItemModifier[], b: ItemModifier[]) => {
      if (a.length !== b.length) return false;
      const idsA = a.map((m) => m.id).sort();
      const idsB = b.map((m) => m.id).sort();
      return idsA.every((val, index) => val === idsB[index]);
    };

    const existingIndex = cart.findIndex(
      (c) =>
        c.item.id === modifyingItem.id &&
        c.notes === itemNotes &&
        isSameModifiers(c.modifiers, selectedModifiers)
    );

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([
        ...cart,
        {
          item: modifyingItem,
          quantity: 1,
          notes: itemNotes,
          modifiers: selectedModifiers
        }
      ]);
    }

    handleCloseModifierModal();
  };

  const handleRemoveFromCart = (index: number) => {
    const updated = [...cart];
    if (updated[index].quantity > 1) {
      updated[index].quantity -= 1;
      setCart(updated);
    } else {
      updated.splice(index, 1);
      setCart(updated);
    }
  };

  const calculateCartTotal = () => {
    return cart.reduce((sum, entry) => {
      const basePrice = entry.item.base_price;
      const modsPrice = entry.modifiers.reduce((mSum, m) => mSum + m.extra_price, 0);
      return sum + (basePrice + modsPrice) * entry.quantity;
    }, 0);
  };

  const handleSendOrder = () => {
    if (!selectedTable || cart.length === 0) return;

    const itemsToSubmit = cart.flatMap((c) => {
      return Array.from({ length: c.quantity }).map(() => ({
        itemId: c.item.id,
        notes: c.notes || undefined,
        selectedModifiers: c.modifiers.map((m) => m.id)
      }));
    });

    createOrder(selectedTable.id, itemsToSubmit);
    // Desbloquear mesa
    unlockTable(selectedTable.id);
    setSelectedTable(null);
    setIsOrdering(false);
    setCart([]);
  };

  const handleCleanTable = (tableId: string) => {
    setTableStatus(tableId, "empty");
    unlockTable(tableId);
    setSelectedTable(null);
  };

  const handlePayOrder = (orderId: string) => {
    // Edge Case: Si una orden tiene ítems marcados como pendientes/preparando en la cocina,
    // alertar al cajero antes de cerrar la cuenta.
    const activeItems = orderItems.filter((oi) => oi.order_id === orderId);
    const hasUnpreparedItems = activeItems.some(
      (oi) => oi.status === "pending" || oi.status === "preparing"
    );

    if (hasUnpreparedItems) {
      const confirmPay = confirm(
        "⚠️ ¡Atención! Esta comanda todavía tiene platillos pendientes o en preparación en la cocina. ¿Estás seguro de que deseas realizar el cobro y cerrar la mesa ahora?"
      );
      if (!confirmPay) return;
    }

    if (selectedTable) {
      unlockTable(selectedTable.id);
    }
    payOrder(orderId);
    setSelectedTable(null);
  };



  const filteredMenuItems = menuItems.filter((item) => item.category_id === activeCategory);

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground select-none transition-colors duration-150">
      
      {/* Navbar Superior Táctil de Cafetería */}
      <header className="h-16 border-b border-card-border px-3 sm:px-6 flex items-center justify-between bg-card z-20 shrink-0 shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-10 h-10 bg-background border border-border rounded-xl flex items-center justify-center shadow-xs">
            <Coffee className="w-5 h-5 text-ring" />
          </div>
          <div className="hidden sm:block">
            <span className="text-sm font-black tracking-wide font-serif uppercase text-foreground">{restaurant.name}</span>
            <span className="text-[10px] text-foreground/50 block uppercase tracking-widest mt-0.5 font-bold">
              {currentUser.role === "waiter" ? "Toma de Comandas" : "Caja y Facturación"}
            </span>
          </div>
        </div>

        {/* Estatus, Cambiar Tema e Identificación */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-background px-2.5 py-1.5 sm:px-3 rounded-full border border-card-border shadow-xs">
            <User className="w-3.5 h-3.5 text-ring" />
            <span className="text-xs font-bold text-foreground hidden sm:inline">{currentUser.name}</span>
            <span className="text-[8px] bg-card text-foreground/75 border border-card-border px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold scale-90 hidden sm:inline-block">
              {currentUser.role === "cashier" ? "Cajero" : "Mesero"}
            </span>
          </div>

          {/* Botón Cambiar Tema */}
          <button
            onClick={toggleTheme}
            className="touch-target px-2.5 sm:px-3 h-9 bg-card hover:bg-background rounded-full border border-card-border flex items-center justify-center transition-all text-foreground active:scale-90 shadow-xs"
            title="Cambiar Tema"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
          </button>

          {/* Botón Cerrar Sesión */}
          <button
            onClick={handleLogOut}
            className="touch-target px-2.5 sm:px-3 h-9 bg-card hover:bg-crimson-500/10 hover:text-crimson-600 dark:hover:text-crimson-450 rounded-full border border-card-border hover:border-crimson-500/50 flex items-center justify-center transition-all text-foreground shadow-xs"
            title="Cerrar Sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Cuerpo Principal */}
      <div className="flex-1 overflow-hidden relative flex">
        
        {/* VISTA 1: MATRIZ DE MESAS MATE Y LIMPIA */}
        {!selectedTable && (
          <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-background">
            
            {/* Lado Izquierdo: Matriz de Mesas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4 shrink-0 border-b border-border/40 pb-4">
                <div>
                  <h2 className="text-base font-black uppercase tracking-wider text-foreground font-serif">Mesas de la Cafetería</h2>
                  <p className="text-xs text-foreground/50 mt-1">Selecciona una ubicación para tomar pedidos o revisar cuenta.</p>
                </div>
                
                {/* Leyenda de estados en colores mates */}
                <div className="flex gap-4 text-[9px] font-extrabold uppercase tracking-widest text-foreground/50 select-none">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full border border-card-border bg-card shadow-xs" />
                    <span>Vacía</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-terracotta-500/20 border border-terracotta-500/40" />
                    <span>Ocupada</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-foreground/20 border border-border" />
                    <span>Sucia</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-6 my-auto w-full">
                {tables.map((table) => {
                  const activeOrder = getActiveOrderForTable(table.id);
                  const isLocked = table.locked_by && table.locked_by !== currentUser.id;
                  const lockingUser = isLocked ? users.find((u) => u.id === table.locked_by) : null;
                  
                  return (
                    <button
                      key={table.id}
                      onClick={() => handleTableClick(table)}
                      className={`touch-target aspect-square rounded-[2rem] flex flex-col items-center justify-center p-4 border transition-all active:scale-95 duration-200 outline-none shadow-xs relative ${
                        isLocked
                          ? "bg-crimson-100/5 border-crimson-500/20 text-crimson-700/60 dark:text-crimson-500/60 opacity-60"
                          : table.current_status === "occupied"
                          ? "bg-terracotta-500/10 border-terracotta-500/40 text-terracotta-700 dark:text-terracotta-200 hover:bg-terracotta-500/20"
                          : table.current_status === "dirty"
                          ? "bg-foreground/10 border-border text-foreground/50 opacity-60"
                          : "bg-card border-card-border text-foreground hover:bg-background/80 hover:border-ring"
                      }`}
                    >
                      {isLocked ? (
                        <span className="absolute top-3 right-3 text-[7px] bg-crimson-500 text-white font-extrabold px-1.5 py-0.5 rounded-full uppercase tracking-widest flex items-center shadow-xs">
                          🔒 Bloqueada
                        </span>
                      ) : null}

                      <span className="text-[10px] font-extrabold tracking-wider uppercase text-foreground/40 mb-1">Mesa</span>
                      <span className="text-3xl font-black tracking-tight font-serif">{table.table_number.replace("Mesa ", "")}</span>
                      
                      {isLocked ? (
                        <span className="text-[8px] font-bold text-crimson-600 dark:text-crimson-450 mt-2 px-1.5 py-0.5 bg-crimson-100/40 dark:bg-crimson-950/20 rounded-md border border-crimson-500/10 text-center max-w-[90%] truncate">
                          Por: {lockingUser?.name.split(" ")[0] || "Mesero"}
                        </span>
                      ) : table.current_status === "occupied" && activeOrder ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-terracotta-500/20 text-terracotta-700 dark:text-terracotta-300 mt-3 border border-terracotta-500/20 font-mono">
                          ${activeOrder.total_amount.toFixed(2)} MXN
                        </span>
                      ) : table.current_status === "dirty" ? (
                        <span className="text-[8px] font-black uppercase tracking-wider text-foreground/45 mt-3 border border-border px-2 py-0.5 rounded-lg bg-card shadow-xs">
                          Sucia
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
              
              {/* Pequeña ayuda visual mate */}
              <div className="shrink-0 mt-8 text-center text-xs text-foreground/60 max-w-sm mx-auto bg-card border border-card-border p-3.5 rounded-2xl flex items-center gap-2.5 shadow-xs">
                <HelpCircle className="w-4 h-4 text-ring shrink-0" />
                <p className="text-left leading-normal font-semibold">
                  {currentUser.role === "waiter" 
                    ? "Toma comandas libremente. Una vez enviadas, el cliente deberá acudir a caja para pagar." 
                    : "Selecciona una mesa ocupada o utiliza el panel lateral de cobro rápido de caja para facturar."}
                </p>
              </div>
            </div>

            {/* Lado Derecho (Solo Cajero/Admin): Caja Rápida de Facturación */}
            {currentUser.role !== "waiter" && (
              <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-card-border bg-card/30 flex flex-col shrink-0 overflow-hidden">
                <div className="p-4 border-b border-card-border bg-card flex items-center justify-between shadow-xs select-none">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-sage-600 dark:text-sage-400" />
                    <span className="text-[10px] font-black uppercase tracking-widest text-foreground/60">Cuentas por Cobrar (Caja)</span>
                  </div>
                  <span className="bg-sage-600/10 text-sage-750 dark:text-sage-250 border border-sage-500/20 font-black px-2 py-0.5 rounded-lg text-[10px] shrink-0 font-mono">
                    {orders.filter(o => o.status === "open").length} activas
                  </span>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar bg-card/10">
                  {orders.filter(o => o.status === "open").length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 py-16">
                      <Check className="w-8 h-8 text-sage-600 mb-3 animate-bounce" />
                      <p className="text-[10px] text-foreground/50 font-black uppercase tracking-widest">Caja al corriente</p>
                      <p className="text-[9px] text-foreground/45 mt-1.5 max-w-[170px] leading-normal font-semibold">No hay deudores ni comandas abiertas pendientes en el local.</p>
                    </div>
                  ) : (
                    orders.filter(o => o.status === "open").map((order) => {
                      const table = tables.find((t) => t.id === order.table_id);
                      const waiter = users.find((u) => u.id === order.waiter_id);
                      
                      return (
                        <div
                          key={order.id}
                          className="bg-background border border-card-border p-4 rounded-2xl flex flex-col justify-between hover:border-ring transition-all shadow-xs cursor-pointer"
                          onClick={() => {
                            if (table) handleTableClick(table);
                          }}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-serif text-sm font-black text-foreground block">
                                {table?.table_number || "Mesa"}
                              </span>
                              <span className="text-[8px] text-foreground/45 uppercase tracking-wider block mt-1.5 font-bold">
                                Atendió: {waiter?.name.split(" ")[0] || "Mesero"}
                              </span>
                              <span className="text-[8px] text-foreground/30 font-mono block mt-0.5">
                                Ticket #{order.id.slice(-4).toUpperCase()}
                              </span>
                            </div>
                            <span className="font-mono text-xs font-black text-sage-650 dark:text-sage-350">
                              ${order.total_amount.toFixed(2)} MXN
                            </span>
                          </div>
                          
                          <div className="flex gap-2 mt-3.5 pt-3 border-t border-card-border/50">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (table) handleTableClick(table);
                              }}
                              className="touch-target flex-1 py-2 bg-background hover:bg-card border border-card-border text-foreground rounded-xl text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all text-center"
                            >
                              Ver Detalle
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePayOrder(order.id);
                              }}
                              className="touch-target flex-1 py-2 bg-sage-600 hover:bg-sage-700 text-white rounded-xl text-[9px] font-black uppercase tracking-wider active:scale-95 transition-all text-center font-bold shadow-xs"
                            >
                              Cobrar
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

          </div>
        )}

        {/* VISTA 2: DETALLES DE MESA SELECCIONADA */}
        {selectedTable && (
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            
            {/* SUB-FLUJO A: LA MESA YA TIENE COMANDAS EN CURSO */}
            {selectedTable.current_status === "occupied" && !isOrdering ? (
              <div className="flex-1 overflow-y-auto p-6 md:p-8 flex flex-col justify-between">
                
                {/* Cabecera Mesa */}
                <div className="flex items-center justify-between mb-8 shrink-0 pb-4 border-b border-border">
                  <button
                    onClick={handleBackToTables}
                    className="touch-target bg-card hover:bg-background text-foreground px-4 rounded-full border border-card-border flex items-center justify-center gap-2 text-xs font-bold transition-all active:scale-95 shadow-xs"
                  >
                    <ArrowLeft className="w-4 h-4 text-ring" />
                    Ver Mesas
                  </button>
                  
                  <div className="text-right">
                    <h2 className="text-xl font-black font-serif text-terracotta-600 dark:text-terracotta-200">{selectedTable.table_number}</h2>
                    <span className="text-[8px] bg-terracotta-500/10 text-terracotta-600 dark:text-terracotta-300 px-2.5 py-0.5 rounded-lg uppercase tracking-wider font-extrabold border border-terracotta-500/20 mt-1 inline-block">
                      Cuenta Activa
                    </span>
                  </div>
                </div>

                {/* Listado de comanda activa */}
                {(() => {
                  const activeOrder = getActiveOrderForTable(selectedTable.id);
                  if (!activeOrder) return null;

                  const items = getOrderItemsForOrder(activeOrder.id);

                  return (
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="space-y-4 max-w-2xl w-full mx-auto">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Productos en Mesa</h3>
                          <span className="text-[10px] text-foreground/50 font-bold uppercase font-mono">Comanda #{activeOrder.id.slice(-4).toUpperCase()}</span>
                        </div>
                        
                        {items.length === 0 ? (
                          <p className="text-xs text-foreground/50 italic">No hay productos tomados.</p>
                        ) : (
                          <div className="space-y-2">
                            {items.map((oi) => {
                              const isCancelled = oi.status === "cancelled";
                              return (
                                <div
                                  key={oi.id}
                                  className={`bg-card border border-card-border p-4 rounded-2xl flex items-center justify-between transition-all shadow-xs ${
                                    isCancelled ? "opacity-50 border-dashed" : ""
                                  }`}
                                >
                                  <div>
                                    <div className="flex items-center gap-3">
                                      <span className={`font-bold text-sm ${isCancelled ? "line-through text-foreground/40" : "text-foreground"}`}>
                                        {oi.item?.name}
                                      </span>
                                      <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider border ${
                                        isCancelled
                                          ? "bg-crimson-100 text-crimson-700 dark:bg-crimson-950/20 dark:text-crimson-500 border-crimson-200 dark:border-crimson-900/20"
                                          : oi.status === "pending"
                                          ? "bg-background text-foreground/60 border-border"
                                          : oi.status === "preparing"
                                          ? "bg-terracotta-500/10 text-terracotta-700 dark:text-terracotta-300 border-terracotta-500/20"
                                          : oi.status === "ready"
                                          ? "bg-sage-500/10 text-sage-700 dark:text-sage-200 border-sage-500/20 animate-cozy-pulse font-extrabold"
                                          : "bg-background text-foreground/40 border-transparent"
                                      }`}>
                                        {isCancelled && "Cancelado"}
                                        {oi.status === "pending" && "Pendiente"}
                                        {oi.status === "preparing" && "En Cocción"}
                                        {oi.status === "ready" && "Listo en Barra"}
                                        {oi.status === "served" && "Servido"}
                                      </span>
                                    </div>

                                    {/* Modificadores */}
                                    {oi.modifiers.length > 0 && (
                                      <div className={`flex flex-wrap gap-1.5 mt-1.5 ${isCancelled ? "opacity-50" : ""}`}>
                                        {oi.modifiers.map((m) => (
                                          <span
                                            key={m.id}
                                            className="text-[9px] bg-background text-foreground/70 px-2 py-0.2 rounded border border-card-border"
                                          >
                                            + {m.modifier_name}
                                          </span>
                                        ))}
                                      </div>
                                    )}

                                    {oi.notes && (
                                      <p className={`text-xs font-semibold italic mt-2 ${isCancelled ? "text-foreground/40 line-through" : "text-terracotta-600 dark:text-terracotta-400"}`}>
                                        Nota: &quot;{oi.notes}&quot;
                                      </p>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center gap-4">
                                    <span className={`text-xs font-mono font-bold ${isCancelled ? "line-through text-foreground/45" : "text-foreground"}`}>
                                      ${oi.item?.base_price.toFixed(2)} MXN
                                    </span>
                                    
                                    {!isCancelled && (oi.status === "pending" || oi.status === "preparing") && (
                                      <button
                                        onClick={() => setCancellingOrderItemId(oi.id)}
                                        className="w-7 h-7 bg-card hover:bg-crimson-500/10 text-crimson-600 dark:text-crimson-500 border border-card-border hover:border-crimson-500/30 rounded-lg flex items-center justify-center text-xs font-bold active:scale-90 transition-all outline-none"
                                        title="Cancelar Platillo"
                                      >
                                        ✕
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Control de cobro y adición */}
                      <div className="border-t border-border pt-6 mt-6 max-w-2xl w-full mx-auto">
                        <div className="flex justify-between items-center mb-6">
                          <span className="text-xs text-foreground/50 font-extrabold uppercase tracking-wider">Total Acumulado:</span>
                          <span className="text-2xl font-black font-mono text-foreground font-serif">${activeOrder.total_amount.toFixed(2)} MXN</span>
                        </div>

                        {currentUser.role === "waiter" ? (
                          <div className="space-y-3">
                            <button
                              onClick={() => setIsOrdering(true)}
                              className="touch-target w-full bg-ring hover:bg-ring/90 text-white font-black rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-xs py-3.5 uppercase tracking-widest shadow-md"
                            >
                              <Plus className="w-4 h-4" />
                              Agregar Platillos a Comanda
                            </button>
                            <div className="bg-card border border-card-border/80 px-4 py-3 rounded-2xl text-center text-[10px] font-bold text-foreground/60 flex items-center justify-center gap-2 select-none shadow-xs">
                              <span>🔒 Solo Cajeros o Administradores pueden procesar cobros.</span>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-4">
                            <button
                              onClick={() => setIsOrdering(true)}
                              className="touch-target bg-card border border-card-border hover:bg-background text-foreground font-bold rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-widest shadow-xs"
                            >
                              <Plus className="w-3.5 h-3.5 text-ring" />
                              Agregar Platos
                            </button>
                            
                            <button
                              onClick={() => handlePayOrder(activeOrder.id)}
                              className="touch-target bg-sage-600 hover:bg-sage-700 text-white font-bold rounded-2xl shadow-xs flex items-center justify-center gap-2 active:scale-95 transition-all text-xs uppercase tracking-widest"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Cobrar Mesa
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

              </div>
            ) : selectedTable.current_status === "dirty" ? (
              /* MESA SUCIA: Marcar limpia */
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center my-auto">
                <AlertCircle className="w-14 h-14 text-coffee-500 mb-4" />
                <h2 className="text-lg font-bold font-serif text-foreground mb-1">{selectedTable.table_number}</h2>
                <p className="text-xs text-foreground/50 max-w-xs mb-8">Esta mesa está pendiente de limpieza. Márquela como limpia para reanudar operaciones.</p>
                <div className="flex gap-4 w-full max-w-xs">
                  <button
                    onClick={handleBackToTables}
                    className="touch-target flex-1 bg-card hover:bg-background text-foreground rounded-2xl border border-card-border font-bold active:scale-95 transition-all text-xs shadow-xs"
                  >
                    Volver
                  </button>
                  <button
                    onClick={() => handleCleanTable(selectedTable.id)}
                    className="touch-target flex-1 bg-sage-600 hover:bg-sage-700 text-white rounded-2xl font-bold shadow-xs active:scale-95 transition-all text-xs"
                  >
                    Mesa Limpia
                  </button>
                </div>
              </div>
            ) : (
              /* TOMA DE COMANDA NUEVA CON GUIAS INTUITIVAS */
              <>
                {/* Selector de pestañas móvil */}
                <div className="md:hidden flex border-b border-border bg-card shrink-0 select-none">
                  <button
                    onClick={() => setActiveOrderingTab("menu")}
                    className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all ${
                      activeOrderingTab === "menu"
                        ? "border-ring text-ring font-black"
                        : "border-transparent text-foreground/60"
                    }`}
                  >
                    Menú
                  </button>
                  <button
                    onClick={() => setActiveOrderingTab("cart")}
                    className={`flex-1 py-3 text-xs font-bold text-center border-b-2 transition-all flex items-center justify-center gap-2 ${
                      activeOrderingTab === "cart"
                        ? "border-ring text-ring font-black"
                        : "border-transparent text-foreground/60"
                    }`}
                  >
                    <span>Carrito</span>
                    <span className="bg-background text-foreground text-[10px] px-1.5 py-0.5 rounded-full border border-border">
                      {cart.reduce((sum, c) => sum + c.quantity, 0)}
                    </span>
                  </button>
                </div>

                {/* Panel Izquierdo: Menú */}
                <div className={`flex-1 flex flex-col border-r border-border overflow-hidden bg-background ${
                  activeOrderingTab === "menu" ? "flex" : "hidden md:flex"
                }`}>
                  
                  {/* Banner guía de flujo */}
                  <div className="bg-card border-b border-card-border px-4 py-2 flex items-center gap-2 text-[10px] text-foreground/50 font-bold uppercase tracking-wider shrink-0 select-none">
                    <span className="text-ring">{selectedTable.table_number}</span>
                    <span>➔</span>
                    <span>Paso 2: Agrega platos de la categoría activa | Precios en pesos mexicanos ($ MXN)</span>
                  </div>

                  {/* Header Menú */}
                  <div className="p-4 border-b border-border flex items-center justify-between shrink-0 bg-background">
                    <button
                      onClick={handleBackToTables}
                      className="touch-target bg-card hover:bg-background text-foreground px-4 rounded-full border border-card-border flex items-center justify-center gap-2 text-xs font-bold transition-all active:scale-95 shadow-xs"
                    >
                      <ArrowLeft className="w-4 h-4 text-ring" />
                      Mesa
                    </button>

                    <div className="text-right">
                      <h2 className="text-sm font-black font-serif text-foreground uppercase tracking-widest">{selectedTable.table_number}</h2>
                      <span className="text-[9px] text-foreground/50 font-bold block uppercase tracking-wider">Nueva Comanda</span>
                    </div>
                  </div>

                  {/* Categorías Mate Organizadas */}
                  <div className="px-4 py-3 border-b border-border overflow-x-auto flex gap-2 shrink-0 select-none no-scrollbar bg-background">
                    {menuCategories.filter(c => c.is_active).map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setActiveCategory(cat.id)}
                        className={`touch-target px-5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border outline-none ${
                          activeCategory === cat.id
                            ? "bg-ring text-white border-ring font-black shadow-xs"
                            : "bg-card border border-card-border text-foreground/75 hover:bg-background"
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>

                  {/* Platillos del Menú */}
                  <div className="flex-1 overflow-y-auto p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-background">
                    {filteredMenuItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleOpenModifierModal(item)}
                        disabled={!item.is_available}
                        className={`touch-target rounded-[1.8rem] p-5 border text-left flex flex-col justify-between transition-all active:scale-95 duration-200 outline-none relative overflow-hidden shadow-xs ${
                          item.is_available
                            ? "bg-card border-card-border hover:bg-background/80 hover:border-ring text-foreground"
                            : "bg-card/40 border border-card-border/40 text-foreground/30 cursor-not-allowed opacity-40"
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start">
                            <span className="font-extrabold text-sm leading-tight max-w-[85%]">{item.name}</span>
                            {!item.is_available && (
                              <span className="text-[8px] bg-crimson-100 text-crimson-700 dark:bg-crimson-950/20 dark:text-crimson-500 border border-crimson-200 dark:border-crimson-900/20 font-black px-1.5 py-0.5 rounded uppercase tracking-widest">
                                Agotado
                              </span>
                            )}
                          </div>
                          
                          {item.is_available && (
                            <div className="flex items-center gap-1.5 text-[9px] text-foreground/50 font-bold uppercase tracking-wider mt-2.5">
                              <Sparkles className="w-3 h-3 text-ring" />
                              <span>Personalizar</span>
                            </div>
                          )}
                        </div>

                        <span className="text-sm font-black font-mono text-foreground mt-4 block">
                          ${item.base_price.toFixed(2)} MXN
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Panel Derecho: Carrito de Comanda */}
                <div className={`w-full md:w-80 bg-background border-t md:border-t-0 md:border-l border-border flex flex-col justify-between shrink-0 overflow-hidden ${
                  activeOrderingTab === "cart" ? "flex" : "hidden md:flex"
                }`}>
                  
                  {/* Header Carrito */}
                  <div className="p-4 border-b border-card-border flex items-center justify-between shrink-0 bg-card shadow-xs">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-ring" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-foreground/60">Platos de la Comanda</span>
                    </div>
                    <span className="bg-background text-foreground font-bold px-2 py-0.5 rounded-lg text-[10px] border border-border">
                      {cart.reduce((sum, c) => sum + c.quantity, 0)} items
                    </span>
                  </div>

                  {/* Listado Carrito */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background">
                    {cart.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-4">
                        <Utensils className="w-7 h-7 text-foreground/20 mb-2" />
                        <p className="text-[10px] text-foreground/50 font-black uppercase tracking-widest">Sin platos seleccionados</p>
                        <p className="text-[9px] text-foreground/40 mt-1 max-w-[150px] leading-normal font-semibold">Pulsa los platos para agregarlos con notas a la comanda activa.</p>
                      </div>
                    ) : (
                      cart.map((entry, index) => {
                        const itemPrice = entry.item.base_price;
                        const modsPrice = entry.modifiers.reduce((mSum, m) => mSum + m.extra_price, 0);
                        const entryTotal = (itemPrice + modsPrice) * entry.quantity;

                        return (
                          <div
                            key={index}
                            className="bg-card border border-card-border p-3.5 rounded-2xl flex flex-col justify-between shadow-xs animate-slide-up"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <div>
                                <h4 className="text-xs font-bold text-foreground">{entry.item.name}</h4>
                                {entry.modifiers.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {entry.modifiers.map((m) => (
                                      <span
                                        key={m.id}
                                        className="text-[9px] bg-background text-foreground/70 px-1.5 py-0.2 rounded border border-card-border"
                                      >
                                        +{m.modifier_name}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {entry.notes && (
                                  <p className="text-[10px] text-terracotta-600 dark:text-terracotta-400 font-bold italic mt-1.5">
                                    &quot;{entry.notes}&quot;
                                  </p>
                                )}
                              </div>
                              <span className="text-xs font-mono font-black text-foreground">
                                ${entryTotal.toFixed(2)} MXN
                              </span>
                            </div>

                            <div className="flex justify-between items-center mt-2 pt-2 border-t border-card-border">
                              <span className="text-[9px] text-foreground/50 font-bold uppercase">Cant: {entry.quantity}</span>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleRemoveFromCart(index)}
                                  className="w-7 h-7 bg-background hover:bg-card border border-card-border rounded-lg flex items-center justify-center text-xs font-bold active:scale-90 transition-all text-foreground"
                                >
                                  -
                                </button>
                                <button
                                  onClick={() => {
                                    const updated = [...cart];
                                    updated[index].quantity += 1;
                                    setCart(updated);
                                  }}
                                  className="w-7 h-7 bg-background hover:bg-card border border-card-border rounded-lg flex items-center justify-center text-xs font-bold active:scale-90 transition-all text-foreground"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Subtotal y Botón Enviar comanda */}
                  <div className="p-4 border-t border-card-border bg-card shrink-0 shadow-xs">
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[10px] text-foreground/50 font-black uppercase tracking-wider">Subtotal:</span>
                      <span className="text-lg font-black font-mono text-foreground">${calculateCartTotal().toFixed(2)} MXN</span>
                    </div>

                    <button
                      onClick={handleSendOrder}
                      disabled={cart.length === 0}
                      className={`touch-target w-full rounded-2xl font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest ${
                        cart.length > 0
                          ? "bg-sage-600 hover:bg-sage-700 text-white shadow-xs"
                          : "bg-background text-foreground/30 cursor-not-allowed border border-card-border/60"
                      }`}
                    >
                      <Check className="w-4 h-4" />
                      Enviar Comanda
                    </button>
                  </div>

                </div>
              </>
            )}

          </div>
        )}

      </div>

      {/* MODAL / DRAWER INTERACTIVO PERSONALIZADO PARA MODIFICADORES */}
      {modifyingItem && (
        <div className="fixed inset-0 bg-black/60 dark:bg-black/80 backdrop-blur-xs z-50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div 
            className="w-full md:max-w-md bg-card border border-card-border rounded-t-[2.2rem] md:rounded-[2.2rem] p-6 max-h-[85vh] md:max-h-[90vh] overflow-y-auto flex flex-col justify-between shadow-2xl animate-slide-up"
            style={{ animation: "slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)" }}
          >
            <div>
              {/* Header Modal */}
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-md font-black font-serif text-foreground">{modifyingItem.name}</h3>
                  <p className="text-[10px] text-ring font-black uppercase tracking-widest mt-1">${modifyingItem.base_price.toFixed(2)} MXN</p>
                </div>
                <button
                  onClick={handleCloseModifierModal}
                  className="touch-target px-3.5 bg-background hover:bg-card rounded-full border border-card-border text-xs font-bold text-foreground transition-all active:scale-95"
                >
                  Cerrar
                </button>
              </div>

              {/* Modificadores */}
              <div className="space-y-4 mb-6">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Opciones Adicionales</h4>
                
                {(() => {
                  const mods = itemModifiers.filter((m) => m.item_id === modifyingItem.id);
                  if (mods.length === 0) {
                    return <p className="text-xs text-foreground/50 italic bg-background p-4 rounded-2xl border border-border">Este plato no requiere modificadores.</p>;
                  }
                  return (
                    <div className="space-y-2">
                      {mods.map((mod) => {
                        const isSelected = !!selectedModifiers.find((m) => m.id === mod.id);
                        const isAvailable = mod.is_available !== false;
                        return (
                          <button
                            key={mod.id}
                            disabled={!isAvailable}
                            onClick={() => handleToggleModifier(mod)}
                            className={`touch-target w-full px-4 rounded-2xl border flex items-center justify-between transition-all outline-none ${
                              !isAvailable
                                ? "opacity-40 cursor-not-allowed bg-background border-dashed border-card-border"
                                : isSelected
                                ? "bg-sage-600/10 border-sage-500/40 text-sage-800 dark:text-sage-200 font-bold"
                                : "bg-background hover:bg-card border border-card-border text-foreground"
                            }`}
                          >
                            <span className="text-xs font-bold">
                              {mod.modifier_name} {!isAvailable && <span className="text-[8px] uppercase tracking-wider font-extrabold text-crimson-600 dark:text-crimson-500 ml-1">(Agotado)</span>}
                            </span>
                            <div className="flex items-center gap-2">
                              {mod.extra_price > 0 && (
                                <span className="text-xs font-mono font-bold text-foreground/60">
                                  +${mod.extra_price.toFixed(2)} MXN
                                </span>
                              )}
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                                isSelected ? "bg-sage-600 border-sage-600 text-white" : "border-card-border"
                              }`}>
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {/* Notas Libres */}
              <div className="space-y-2 mb-8">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Notas Especiales</h4>
                <textarea
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Ej: Extra caliente, sin azúcar, sin crema..."
                  className="w-full bg-background border border-border rounded-2xl p-4 text-xs text-foreground placeholder-foreground/35 focus:outline-none focus:border-ring transition-all resize-none h-20"
                />
              </div>
            </div>

            {/* Acciones Modal */}
            <div className="border-t border-border pt-4 flex gap-4">
              <button
                onClick={handleCloseModifierModal}
                className="touch-target flex-1 bg-background hover:bg-card border border-card-border text-foreground font-bold rounded-2xl text-xs active:scale-95 transition-all uppercase tracking-wider"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddToCart}
                className="touch-target flex-1 bg-sage-600 hover:bg-sage-700 text-white font-bold rounded-2xl text-xs shadow-xs active:scale-95 transition-all uppercase tracking-wider"
              >
                Confirmar plato
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Modal de Auditoría Antifraude al Cancelar */}
      {cancellingOrderItemId && (
        <AuthModal
          title="Autorizar Anulación"
          description="Esta comanda ya está en procesamiento de cocina. Se requiere PIN de administrador o dueño para autorizar mermas."
          onConfirm={(adminUser, justification) => {
            const targetItem = orderItems.find((oi) => oi.id === cancellingOrderItemId);
            if (targetItem) {
              cancelOrderItem(cancellingOrderItemId);
              logAuditAction(
                currentUser.id,
                adminUser.id,
                "item_cancelled",
                {
                  order_id: targetItem.order_id,
                  item_id: targetItem.item_id,
                  item_name: menuItems.find((mi) => mi.id === targetItem.item_id)?.name || "Platillo",
                  justification: justification
                }
              );
            }
            setCancellingOrderItemId(null);
          }}
          onCancel={() => setCancellingOrderItemId(null)}
          requireJustification={true}
        />
      )}

      {/* Animación */}
      <style jsx global>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
