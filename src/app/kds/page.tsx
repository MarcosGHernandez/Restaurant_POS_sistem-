"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/context/DatabaseContext";
import { OrderItem, Order, MenuItem, ItemModifier } from "@/types/database";
import { LogOut, Clock, ArrowRight, Check, Coffee, Layers, Flame, Sun, Moon, Sliders, Power } from "lucide-react";
import { AuthModal } from "../components/AuthModal";

export default function KDSPage() {
  const router = useRouter();
  const {
    restaurant,
    currentUser,
    logout,
    orders,
    orderItems,
    orderItemModifiers,
    menuItems,
    itemModifiers,
    menuCategories,
    tables,
    users,
    updateOrderItemStatus,
    updateMenuItem,
    updateModifierAvailability,
    theme,
    toggleTheme,
    cancelOrderItem,
    logAuditAction
  } = useDatabase();

  // Modo de visualización: "orders" (Agrupado por Mesa) | "items" (Agrupado por Batch/Plato) | "inventory" (Insumos)
  const [viewMode, setViewMode] = useState<"orders" | "items" | "inventory">("orders");
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cancellingOrderItemId, setCancellingOrderItemId] = useState<string | null>(null);

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rerenderizar cada 15 segundos para refrescar relojes
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);

  // Redirigir al Login si no hay usuario o al módulo correcto según su rol (RBAC)
  useEffect(() => {
    if (!isMounted) return;
    if (!currentUser) {
      router.push("/");
      return;
    }
    // Si es del rol de mesero, no tiene permisos en KDS, redirigir de inmediato a POS
    if (currentUser.role === "waiter") {
      router.push("/pos");
    }
  }, [currentUser, isMounted]);

  if (!isMounted) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!currentUser || currentUser.role === "waiter") {
    return null;
  }

  const handleLogOut = () => {
    logout();
    router.push("/");
  };

  const getElapsedTime = (isoString: string): number => {
    const created = new Date(isoString);
    const diffMs = currentTime.getTime() - created.getTime();
    return Math.max(0, Math.floor(diffMs / 1000 / 60));
  };

  const getElapsedColor = (minutes: number): string => {
    if (minutes >= 20) return "text-crimson-600 dark:text-crimson-500 animate-pulse font-extrabold";
    if (minutes >= 10) return "text-terracotta-600 dark:text-terracotta-500 font-bold";
    return "text-foreground/50";
  };

  const getItemDetails = (oi: OrderItem) => {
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
  };

  // --- MODO 1: AGRUPADO POR COMANDA (MESA) ---
  const getActiveOrdersWithItems = () => {
    const openOrders = orders.filter((o) => o.status === "open");

    return openOrders
      .map((order) => {
        const table = tables.find((t) => t.id === order.table_id);
        const waiter = users.find((u) => u.id === order.waiter_id);
        
        const items = orderItems
          .filter((oi) => oi.order_id === order.id && oi.status !== "served")
          .map(getItemDetails);

        return {
          order,
          table,
          waiter,
          items,
          age: getElapsedTime(order.created_at)
        };
      })
      .filter((o) => o.items.length > 0)
      .sort((a, b) => b.age - a.age); // Más antiguos primero
  };

  // --- MODO 2: AGRUPADO POR PLATO (CONSOLIDADO BATCH) ---
  const getConsolidatedItems = () => {
    const activeItems = orderItems
      .filter((oi) => oi.status !== "served")
      .map(getItemDetails);

    const groups: {
      key: string;
      item?: MenuItem;
      modifiers: ItemModifier[];
      status: "pending" | "preparing" | "ready";
      count: number;
      orderItemIds: string[];
      details: { tableNumber: string; waiterName: string; elapsed: number; notes?: string }[];
    }[] = [];

    activeItems.forEach((oi) => {
      if (!oi.item) return;

      const modIds = oi.modifiers.map((m) => m.id).sort().join(",");
      const key = `${oi.item.id}-${modIds}-${oi.status}-${oi.notes || ""}`;

      const existing = groups.find((g) => g.key === key);
      const table = tables.find((t) => t.id === orders.find((o) => o.id === oi.order_id)?.table_id);
      const waiter = users.find((u) => u.id === orders.find((o) => o.id === oi.order_id)?.waiter_id);
      const elapsed = getElapsedTime(oi.created_at);

      const detail = {
        tableNumber: table?.table_number || "Mesas",
        waiterName: waiter?.name || "Mesero",
        elapsed,
        notes: oi.notes
      };

      if (existing) {
        existing.count += 1;
        existing.orderItemIds.push(oi.id);
        existing.details.push(detail);
      } else {
        groups.push({
          key,
          item: oi.item,
          modifiers: oi.modifiers,
          status: oi.status as any,
          count: 1,
          orderItemIds: [oi.id],
          details: [detail]
        });
      }
    });

    return groups.sort((a, b) => {
      const statusWeight = { pending: 1, preparing: 2, ready: 3 };
      return statusWeight[a.status] - statusWeight[b.status];
    });
  };

  const handleUpdateItemStatus = (itemId: string, currentStatus: string) => {
    let nextStatus: any = "served";
    if (currentStatus === "pending") nextStatus = "preparing";
    else if (currentStatus === "preparing") nextStatus = "ready";
    else if (currentStatus === "ready") nextStatus = "served";

    updateOrderItemStatus(itemId, nextStatus);
  };

  const handleCompleteAllInOrder = (orderId: string) => {
    orderItems
      .filter((oi) => oi.order_id === orderId && oi.status !== "served")
      .forEach((oi) => {
        updateOrderItemStatus(oi.id, "ready");
      });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col text-foreground select-none transition-colors duration-150">
      
      {/* Navbar Superior KDS */}
      <header className="h-16 border-b border-card-border px-3 sm:px-6 flex items-center justify-between bg-card z-20 shrink-0 shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-10 h-10 bg-background border border-border rounded-xl flex items-center justify-center shadow-xs">
            <Flame className="w-5 h-5 text-terracotta-600 dark:text-terracotta-500 animate-pulse" />
          </div>
          <div className="hidden sm:block">
            <span className="text-sm font-black tracking-wide font-serif uppercase text-foreground">{restaurant.name}</span>
            <span className="text-[10px] text-terracotta-600 dark:text-terracotta-500 block uppercase tracking-widest mt-0.5 font-black">Cocina & Barra KDS</span>
          </div>
        </div>

        {/* Switcher de Vistas Mate */}
        <div className="flex items-center gap-1.5 sm:gap-2 bg-background border border-card-border p-1 rounded-2xl select-none shadow-xs">
          <button
            onClick={() => setViewMode("orders")}
            className={`touch-target px-2.5 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition-all border border-transparent ${
              viewMode === "orders"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Por Comandas</span>
          </button>
          <button
            onClick={() => setViewMode("items")}
            className={`touch-target px-2.5 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition-all border border-transparent ${
              viewMode === "items"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Consolidado</span>
          </button>
          <button
            onClick={() => setViewMode("inventory")}
            className={`touch-target px-2.5 sm:px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 sm:gap-2 transition-all border border-transparent ${
              viewMode === "inventory"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Insumos</span>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="hidden md:flex items-center gap-2 bg-background px-3 py-1.5 rounded-full border border-card-border text-xs text-foreground font-bold shadow-xs">
            <Clock className="w-3.5 h-3.5 text-ring" />
            <span>{currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>

          {/* Botón Cambiar Tema */}
          <button
            onClick={toggleTheme}
            className="touch-target px-3 bg-card hover:bg-background rounded-full border border-card-border flex items-center justify-center transition-all text-foreground active:scale-90 shadow-xs"
            title="Cambiar Tema"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
          </button>

          <button
            onClick={handleLogOut}
            className="touch-target px-3 bg-card hover:bg-crimson-500/10 hover:text-crimson-600 dark:hover:text-crimson-450 rounded-full border border-card-border hover:border-crimson-500/50 flex items-center justify-center transition-all text-foreground shadow-xs"
            title="Cerrar Sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Cuerpo Principal del KDS */}
      <div className="flex-1 overflow-hidden relative p-3 sm:p-6">
        
        {/* MODO A: AGRUPADO POR COMANDA (KANBAN) */}
        {viewMode === "orders" ? (
          <div className="h-full overflow-x-auto flex gap-6 pb-4 items-start select-none no-scrollbar">
            {getActiveOrdersWithItems().length === 0 ? (
              <div className="flex-1 h-full flex flex-col items-center justify-center text-center p-8">
                <Coffee className="w-14 h-14 text-foreground/20 mb-4" />
                <h3 className="text-base font-bold text-foreground/50 uppercase tracking-widest">Barra y Cocina Despejadas</h3>
                <p className="text-xs text-foreground/45 mt-1.5 max-w-sm">No hay comandas ni bebidas en preparación en este momento.</p>
              </div>
            ) : (
              getActiveOrdersWithItems().map(({ order, table, waiter, items, age }) => (
                <div
                  key={order.id}
                  className="w-80 max-h-full bg-card border border-card-border rounded-[2rem] flex flex-col justify-between shrink-0 overflow-hidden shadow-xs"
                >
                  {/* Tarjeta de Mesa Header */}
                  <div className="p-4 bg-background border-b border-card-border flex items-center justify-between shrink-0">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black tracking-tight text-foreground font-serif">{table?.table_number || "Mesa"}</span>
                        <span className="text-[8px] bg-card text-foreground/75 border border-card-border px-1.5 py-0.5 rounded font-black tracking-wider uppercase shadow-xs">
                          {waiter?.name.split(" ")[0]}
                        </span>
                      </div>
                      <span className="text-[9px] text-foreground/50 block uppercase tracking-widest mt-1">Ticket #{order.id.slice(-4).toUpperCase()}</span>
                    </div>

                    {/* Timer */}
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-ring" />
                      <span className={`text-xs font-bold font-mono ${getElapsedColor(age)}`}>
                        {age} min
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-card/40">
                    {items.map((oi) => {
                      const isCancelled = oi.status === "cancelled";
                      return (
                        <div
                          key={oi.id}
                          className={`w-full rounded-2xl p-4 text-left border flex flex-col justify-between transition-all outline-none shadow-xs relative ${
                            isCancelled
                              ? "bg-crimson-100 dark:bg-crimson-950/10 border-crimson-200 dark:border-crimson-900/35 text-crimson-750 dark:text-crimson-450 opacity-80 cursor-not-allowed"
                              : "bg-background border-border text-foreground hover:border-ring cursor-pointer"
                          } ${
                            !isCancelled && oi.status === "preparing"
                              ? "bg-terracotta-500/10 border-terracotta-500/30 text-terracotta-700 dark:text-terracotta-300 font-extrabold animate-cozy-pulse"
                              : !isCancelled && oi.status === "ready"
                              ? "bg-sage-600/10 border-sage-500/30 text-sage-700 dark:text-sage-200 font-bold"
                              : ""
                          }`}
                          onClick={() => !isCancelled && handleUpdateItemStatus(oi.id, oi.status)}
                        >
                          {/* Botón de Cancelación Antifraude */}
                          {!isCancelled && (oi.status === "pending" || oi.status === "preparing") && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCancellingOrderItemId(oi.id);
                              }}
                              className="absolute top-3.5 right-3.5 w-6 h-6 bg-card hover:bg-crimson-500/10 text-crimson-600 dark:text-crimson-500 border border-card-border hover:border-crimson-500/30 rounded-lg flex items-center justify-center text-[10px] font-black active:scale-90 transition-all outline-none z-10 shadow-xs"
                              title="Cancelar Platillo"
                            >
                              ✕
                            </button>
                          )}

                          <div className="flex justify-between items-start w-full">
                            <span className={`font-extrabold text-xs leading-tight max-w-[70%] ${isCancelled ? "line-through opacity-60 text-crimson-650" : ""}`}>
                              {oi.item?.name}
                            </span>
                            <span className="text-[8px] font-black uppercase tracking-wider block shrink-0 opacity-80 mt-0.5 font-mono mr-5">
                              {isCancelled ? "Cancelado" : oi.status === "pending" ? "Pendiente" : oi.status === "preparing" ? "En Barra" : "Listo"}
                            </span>
                          </div>

                          {/* Modificadores */}
                          {oi.modifiers.length > 0 && (
                            <div className={`flex flex-wrap gap-1.5 mt-2.5 ${isCancelled ? "opacity-40" : ""}`}>
                              {oi.modifiers.map((m) => (
                                <span
                                  key={m.id}
                                  className="text-[9px] font-black uppercase tracking-wider bg-card text-foreground/70 px-2 py-0.2 rounded border border-card-border"
                                >
                                  {m.modifier_name}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Nota de Cocina */}
                          {oi.notes && !isCancelled && (
                            <div className="mt-2.5 bg-terracotta-500/10 border-l-4 border-terracotta-500 p-2 rounded-r-xl w-full">
                              <p className="text-[9px] font-black text-terracotta-700 dark:text-terracotta-450 uppercase tracking-wider leading-normal">
                                Nota: &quot;{oi.notes.toUpperCase()}&quot;
                              </p>
                            </div>
                          )}

                          {/* Alerta de Cancelación para evitar merma */}
                          {isCancelled && (
                            <div className="mt-2.5 bg-crimson-100 dark:bg-crimson-500/10 border border-crimson-300 dark:border-crimson-850 p-2 rounded-xl w-full text-center">
                              <p className="text-[9px] font-black text-crimson-650 dark:text-crimson-500 uppercase tracking-wider leading-normal">
                                ⚠️ ¡NO PREPARAR - CANCELADO! ⚠️
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Acciones Rápidas */}
                  <div className="p-4 bg-background border-t border-card-border shrink-0">
                    <button
                      onClick={() => handleCompleteAllInOrder(order.id)}
                      className="touch-target w-full rounded-2xl bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
                    >
                      <Check className="w-4 h-4" />
                      Completar Mesa
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : viewMode === "items" ? (
          
          /* MODO B: AGRUPADO POR PLATO (CONSOLIDADO) */
          <div className="h-full overflow-y-auto max-w-4xl mx-auto space-y-4 select-none">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/50 shrink-0">Batch de Preparación Rápida</h3>
            
            {getConsolidatedItems().length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center p-8">
                <Coffee className="w-14 h-14 text-foreground/20 mb-4" />
                <h3 className="text-base font-bold text-foreground/50 uppercase tracking-widest">Sin platos pendientes</h3>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {getConsolidatedItems().map((group) => (
                  <div
                    key={group.key}
                    className={`border p-4 rounded-[2rem] flex flex-col md:flex-row justify-between md:items-center gap-4 shadow-xs ${
                      group.status === "pending"
                        ? "bg-card border-card-border text-foreground"
                        : group.status === "preparing"
                        ? "bg-terracotta-500/10 border-terracotta-500/30 text-terracotta-700 dark:text-terracotta-300"
                        : "bg-sage-600/10 border-sage-500/30 text-sage-700 dark:text-sage-200"
                    }`}
                  >
                    <div>
                      {/* Cabecera Grupo */}
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-black bg-background border border-card-border w-9 h-9 rounded-full flex items-center justify-center text-foreground font-mono scale-90 shadow-xs">
                          {group.count}
                        </span>
                        <span className="text-sm font-black font-serif text-foreground">{group.item?.name}</span>
                        <span className={`text-[8px] font-black px-2.5 py-0.5 rounded-lg border uppercase tracking-wider ${
                          group.status === "pending"
                            ? "bg-background border-card-border text-foreground/80"
                            : group.status === "preparing"
                            ? "bg-terracotta-500/20 text-terracotta-700 dark:text-terracotta-300 border-terracotta-500/30"
                            : "bg-sage-600/20 text-sage-700 dark:text-sage-200 border-sage-500/30"
                        }`}>
                          {group.status === "pending" && "Pendiente"}
                          {group.status === "preparing" && "En Cocción"}
                          {group.status === "ready" && "Listo"}
                        </span>
                      </div>
 
                      {/* Modificadores */}
                      {group.modifiers.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2.5 pl-12">
                          {group.modifiers.map((m) => (
                            <span
                              key={m.id}
                              className="text-[9px] font-black uppercase tracking-wider bg-background text-foreground/60 px-2 py-0.2 rounded border border-card-border"
                            >
                              {m.modifier_name}
                            </span>
                          ))}
                        </div>
                      )}
 
                      {/* Detalles por Mesa */}
                      <div className="flex flex-wrap gap-2.5 mt-3 pl-12">
                        {group.details.map((detail, dIdx) => (
                          <div
                            key={dIdx}
                            className="bg-background border border-card-border px-3 py-1.5 rounded-xl flex items-center gap-2 text-[10px]"
                          >
                            <span className="font-extrabold text-foreground">{detail.tableNumber}</span>
                            <span className="text-border">|</span>
                            <span className="text-foreground/60 font-medium">{detail.waiterName.split(" ")[0]}</span>
                            <span className="text-border">|</span>
                            <span className={`font-mono font-bold ${getElapsedColor(detail.elapsed)}`}>
                              {detail.elapsed}m
                            </span>
                            
                            {detail.notes && (
                              <>
                                <span className="text-border">|</span>
                                <span className="text-terracotta-700 dark:text-terracotta-400 font-black">
                                  &quot;{detail.notes.toUpperCase()}&quot;
                                </span>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
 
                    {/* Botón de lote interactivo intuitivo */}
                    <button
                      onClick={() => {
                        group.orderItemIds.forEach((id) => {
                          handleUpdateItemStatus(id, group.status);
                        });
                      }}
                      className={`touch-target px-5 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest md:self-center shrink-0 ${
                        group.status === "pending"
                          ? "bg-terracotta-600 text-white shadow-xs"
                          : group.status === "preparing"
                          ? "bg-sage-600 text-white font-extrabold animate-cozy-pulse shadow-xs"
                          : "bg-background hover:bg-card text-foreground border border-card-border shadow-xs"
                      }`}
                    >
                      {group.status === "pending" && (
                        <>
                          <span>Comenzar Cocción ➔</span>
                        </>
                      )}
                      {group.status === "preparing" && (
                        <>
                          <span>¡Terminado! ✓</span>
                        </>
                      )}
                      {group.status === "ready" && (
                        <>
                          <span>Despachar Lote ✓</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
 
        ) : (
          
          /* MODO C: CONTROL DE INSUMOS DE COCINA */
          <div className="h-full flex flex-col space-y-6 select-none animate-fade-in max-w-5xl mx-auto overflow-hidden">
            
            {/* Header / Búsqueda */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4 shrink-0">
              <div>
                <h3 className="text-md font-bold uppercase tracking-widest text-foreground font-serif">Disponibilidad de Platillos e Insumos</h3>
                <p className="text-[10px] text-foreground/50 mt-1 uppercase tracking-wider">Activa o desactiva platos y opciones según el abasto en cocina.</p>
              </div>

              {/* Input Filtro */}
              <div className="w-full sm:w-72">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filtrar platillo o ingrediente..."
                  className="w-full bg-card border border-card-border hover:border-ring rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all font-bold"
                />
              </div>
            </div>

            {/* Listado en Categorías */}
            <div className="flex-1 overflow-y-auto pr-1 pb-8 space-y-8 no-scrollbar">
              {menuCategories
                .filter((cat) => cat.is_active)
                .map((category) => {
                  // Filtrar platos de la categoría
                  const categoryItems = menuItems.filter((item) => {
                    if (item.category_id !== category.id) return false;
                    
                    // Si hay búsqueda, comprobar nombre del plato o de sus modificadores
                    if (searchQuery.trim()) {
                      const search = searchQuery.toLowerCase();
                      const matchesItem = item.name.toLowerCase().includes(search);
                      const itemMods = itemModifiers.filter((m) => m.item_id === item.id);
                      const matchesMod = itemMods.some((m) => m.modifier_name.toLowerCase().includes(search));
                      return matchesItem || matchesMod;
                    }
                    return true;
                  });

                  if (categoryItems.length === 0) return null;

                  return (
                    <div key={category.id} className="space-y-4">
                      <div className="border-l-4 border-ring pl-3 py-0.5 select-none">
                        <h4 className="text-xs font-black uppercase tracking-widest text-foreground/60">{category.name}</h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {categoryItems.map((item) => {
                          const itemMods = itemModifiers.filter((m) => m.item_id === item.id);
                          return (
                            <div
                              key={item.id}
                              className={`border p-5 rounded-[2rem] flex flex-col justify-between transition-all duration-200 ${
                                item.is_available
                                  ? "bg-card border-card-border hover:border-card-border/80"
                                  : "bg-crimson-100/5 border-crimson-500/20 opacity-70 border-dashed"
                              }`}
                            >
                              <div>
                                {/* Platillo Header */}
                                <div className="flex justify-between items-start gap-2 mb-3">
                                  <div>
                                    <h5 className={`text-xs font-extrabold leading-snug ${!item.is_available ? "line-through text-foreground/45" : "text-foreground"}`}>
                                      {item.name}
                                    </h5>
                                    <span className="text-[9px] text-foreground/50 font-mono font-bold mt-1 block">
                                      ${item.base_price.toFixed(2)} MXN
                                    </span>
                                  </div>

                                  {/* Toggle Button */}
                                  <button
                                    onClick={() => updateMenuItem(item.id, { is_available: !item.is_available })}
                                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
                                      item.is_available
                                        ? "bg-background border-card-border text-foreground hover:bg-card hover:border-ring"
                                        : "bg-crimson-100 border-crimson-250 text-crimson-600 dark:bg-crimson-950/20 dark:border-crimson-900/40 dark:text-crimson-500 font-bold"
                                    }`}
                                    title={item.is_available ? "Marcar Agotado" : "Marcar Disponible"}
                                  >
                                    <Power className="w-4 h-4" />
                                  </button>
                                </div>

                                {/* Modificadores Asociados */}
                                {itemMods.length > 0 && (
                                  <div className="border-t border-card-border/50 pt-3 mt-3 space-y-2">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-foreground/40 block mb-1">Opciones / Ingredientes</span>
                                    <div className="space-y-1.5">
                                      {itemMods.map((mod) => {
                                        const isAvailable = mod.is_available !== false;
                                        return (
                                          <div
                                            key={mod.id}
                                            className={`flex justify-between items-center bg-background border p-2 rounded-xl text-[10px] ${
                                              isAvailable ? "border-card-border" : "border-crimson-500/10 opacity-70 border-dashed"
                                            }`}
                                          >
                                            <span className={`font-bold ${isAvailable ? "text-foreground/80" : "line-through text-foreground/40"}`}>
                                              {mod.modifier_name} {mod.extra_price > 0 && `(+$${mod.extra_price.toFixed(2)} MXN)`}
                                            </span>

                                            <button
                                              onClick={() => updateModifierAvailability(mod.id, !isAvailable)}
                                              className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-wider border transition-all ${
                                                isAvailable
                                                  ? "bg-card border-card-border text-foreground/70 hover:border-ring hover:text-foreground"
                                                  : "bg-crimson-100 border border-crimson-250 text-crimson-600 dark:bg-crimson-950/20 dark:border-crimson-900/40 dark:text-crimson-500 font-bold"
                                              }`}
                                            >
                                              {isAvailable ? "Disponible" : "Agotado"}
                                            </button>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Warning de plato agotado */}
                              {!item.is_available && (
                                <div className="mt-4 bg-crimson-100/15 border border-crimson-300/30 p-2 rounded-xl text-center">
                                  <span className="text-[9px] font-black uppercase tracking-widest text-crimson-600 dark:text-crimson-500">PLATILLO AGOTADO (TOMA INACTIVA)</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

              {/* Si hay búsqueda y nada coincide */}
              {searchQuery.trim() && !menuItems.some((item) => {
                const search = searchQuery.toLowerCase();
                const matchesItem = item.name.toLowerCase().includes(search);
                const itemMods = itemModifiers.filter((m) => m.item_id === item.id);
                const matchesMod = itemMods.some((m) => m.modifier_name.toLowerCase().includes(search));
                return matchesItem || matchesMod;
              }) && (
                <div className="text-center p-8 bg-card border border-card-border rounded-[2.2rem] py-16">
                  <Sliders className="w-10 h-10 text-foreground/20 mx-auto mb-3" />
                  <span className="text-xs font-black uppercase tracking-widest text-foreground/50 block">Sin coincidencias de insumos</span>
                  <p className="text-[10px] text-foreground/45 mt-1">Intenta con otro término o ingrediente.</p>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Modal de Auditoría Antifraude al Cancelar desde KDS */}
      {cancellingOrderItemId && (
        <AuthModal
          title="Autorizar Anulación (KDS)"
          description="Esta orden ya está en cola de cocina. Se requiere PIN de administrador o dueño para autorizar mermas."
          onConfirm={(adminUser, justification) => {
            const targetItem = orderItems.find((oi) => oi.id === cancellingOrderItemId);
            if (targetItem) {
              cancelOrderItem(cancellingOrderItemId);
              logAuditAction(
                currentUser.id,
                adminUser.id,
                "item_cancelled",
                {
                  kds_cancelled: true,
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

      </div>
    </div>
  );
}
