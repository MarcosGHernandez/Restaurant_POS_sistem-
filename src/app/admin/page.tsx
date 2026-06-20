"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/context/DatabaseContext";
import { UserRole } from "@/types/database";
import { 
  DollarSign, 
  Users, 
  Coffee, 
  Settings, 
  TrendingUp, 
  Grid,
  Plus, 
  Trash2, 
  AlertTriangle, 
  Sparkles, 
  Layers, 
  LogOut, 
  UserPlus, 
  Activity, 
  ShoppingBag,
  Power,
  RotateCcw,
  Sun,
  Moon,
  Check,
  X,
  Key
} from "lucide-react";

export default function AdminPage() {
  const router = useRouter();
  const {
    restaurant,
    currentUser,
    logout,
    orders,
    orderItems,
    menuItems,
    itemModifiers,
    menuCategories,
    users,
    tables,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    addCategory,
    updateCategory,
    addUser,
    updateUserPin,
    updateUser,
    deleteUser,
    addTable,
    deleteTable,
    resetDatabase,
    theme,
    toggleTheme,
    cashSessions,
    auditLogs,
    openCashSession,
    closeCashSession
  } = useDatabase();

  // Tab activo: "kpis" | "menu" | "tables" | "staff" | "system" | "cash"
  const [activeTab, setActiveTab] = useState<"kpis" | "menu" | "tables" | "staff" | "system" | "cash">("kpis");

  // Formulario Nueva Mesa
  const [newTableNumber, setNewTableNumber] = useState<string>("");

  // Formulario Nuevo Platillo
  const [newItemName, setNewItemName] = useState<string>("");
  const [newItemPrice, setNewItemPrice] = useState<string>("");
  const [newItemCategory, setNewItemCategory] = useState<string>("");
  const [modifiersList, setModifiersList] = useState<{ modifier_name: string; extra_price: number }[]>([]);
  const [modNameInput, setModNameInput] = useState<string>("");
  const [modPriceInput, setModPriceInput] = useState<string>("");

  // Formulario Nueva Categoría
  const [newCatName, setNewCatName] = useState<string>("");

  // Formulario Nuevo Usuario
  const [newUserName, setNewUserName] = useState<string>("");
  const [newUserRole, setNewUserRole] = useState<UserRole>("waiter");
  const [newUserPin, setNewUserPin] = useState<string>("");

  // Edición de PIN de personal
  const [editingUserPinId, setEditingUserPinId] = useState<string | null>(null);
  const [newUserPinInput, setNewUserPinInput] = useState<string>("");

  // Edición completa de perfil de personal (Nombre, Rol, PIN)
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState<string>("");
  const [editUserRole, setEditUserRole] = useState<UserRole>("waiter");
  const [editUserPin, setEditUserPin] = useState<string>("");

  // Estado para expandir transacciones de venta detalladas (acordeón interactivo)
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Estados para Cortes y Caja Administrativos
  const [cashOpeningBalance, setCashOpeningBalance] = useState<string>("");
  const [cashClosingBalance, setCashClosingBalance] = useState<string>("");
  const [cashDifferenceInfo, setCashDifferenceInfo] = useState<{ expected: number; difference: number } | null>(null);

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Redirigir si no hay sesión (Opción B)
  useEffect(() => {
    if (!isMounted) return;
    if (!currentUser) {
      router.push("/");
    } else if (currentUser.role !== "admin" && currentUser.role !== "owner") {
      if (currentUser.role === "waiter") router.push("/pos");
      else if (currentUser.role === "kitchen") router.push("/kds");
    }
  }, [currentUser, isMounted]);

  if (!isMounted) {
    return <div className="min-h-screen bg-background" />;
  }

  if (!currentUser || (currentUser.role !== "admin" && currentUser.role !== "owner")) {
    return null;
  }

  // --- CÁLCULO DE KPIS ---
  const totalSales = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.total_amount, 0);

  const completedOrdersCount = orders.filter((o) => o.status === "paid").length;
  const servedItemsCount = orderItems.filter((oi) => oi.status === "served").length;
  const averageTicket = completedOrdersCount > 0 ? totalSales / completedOrdersCount : 0;

  // --- FORMULARIOS ---
  const handleCreateMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemPrice || !newItemCategory) return;

    addMenuItem({
      name: newItemName,
      base_price: parseFloat(parseFloat(newItemPrice).toFixed(2)),
      category_id: newItemCategory,
      is_available: true
    }, modifiersList);

    setNewItemName("");
    setNewItemPrice("");
    setModifiersList([]);
    if (menuCategories.length > 0) {
      setNewItemCategory(menuCategories[0].id);
    }
  };

  const handleAddModifierToList = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!modNameInput.trim()) return;
    const price = modPriceInput ? parseFloat(parseFloat(modPriceInput).toFixed(2)) : 0.00;
    setModifiersList((prev) => [...prev, { modifier_name: modNameInput.trim(), extra_price: price }]);
    setModNameInput("");
    setModPriceInput("");
  };

  const handleRemoveModifierFromList = (index: number) => {
    setModifiersList((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;

    addCategory(newCatName);
    setNewCatName("");
  };

  const handleCreateTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNumber.trim()) return;

    addTable(newTableNumber.trim());
    setNewTableNumber("");
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserPin || newUserPin.length !== 5) return;

    await addUser(newUserName, newUserRole, newUserPin);
    setNewUserName("");
    setNewUserPin("");
    setNewUserRole("waiter");
  };

  const handleSavePin = async (userId: string) => {
    if (newUserPinInput.length !== 5) {
      alert("El PIN debe tener exactamente 5 dígitos numéricos.");
      return;
    }
    await updateUserPin(userId, newUserPinInput);
    setEditingUserPinId(null);
    setNewUserPinInput("");
  };

  const handleSaveProfile = async (userId: string) => {
    if (!editUserName.trim()) {
      alert("El nombre no puede estar vacío.");
      return;
    }
    if (editUserPin && editUserPin.length !== 5) {
      alert("El PIN opcional debe tener exactamente 5 dígitos.");
      return;
    }
    
    await updateUser(userId, {
      name: editUserName,
      role: editUserRole,
      pin: editUserPin || undefined
    });
    
    setEditingUserId(null);
    setEditUserName("");
    setEditUserPin("");
  };

  const handleToggleAvailability = (id: string, current: boolean) => {
    updateMenuItem(id, { is_available: !current });
  };

  const handleToggleCategoryActive = (id: string, current: boolean) => {
    updateCategory(id, { is_active: !current });
  };

  // --- CARGA MASIVA CSV ---
  const parseCSVLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  };

  const exportMenuToCSV = () => {
    const headers = ["categoria_nombre", "platillo_nombre", "precio_base", "modificadores"];
    const rows = menuItems.map((item) => {
      const cat = menuCategories.find((c) => c.id === item.category_id);
      const catName = cat ? cat.name : "Sin Categoría";
      const itemMods = itemModifiers.filter((m) => m.item_id === item.id);
      const modsString = itemMods
        .map((m) => `${m.modifier_name}:${m.extra_price.toFixed(2)}`)
        .join(" | ");
      return [
        `"${catName.replace(/"/g, '""')}"`,
        `"${item.name.replace(/"/g, '""')}"`,
        item.base_price.toFixed(2),
        `"${modsString.replace(/"/g, '""')}"`
      ];
    });

    const csvContent = "\ufeff" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "menu_el_cafecito.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadCSVTemplate = () => {
    const headers = ["categoria_nombre", "platillo_nombre", "precio_base", "modificadores"];
    const rows = [
      ["Cafetería Caliente", "Espresso Doble", "3.00", "Leche Entera:0 | Leche Almendras:0.75 | Extra Shot:1.00"],
      ["Alimentos y Bocadillos", "Sandwich Premium", "7.50", "Pan Integral:0 | Queso Extra:1.20 | Tocino:1.50"],
      ["Bebidas Frías y Frappés", "Limonada Imperial", "4.00", "Con Gas:0.30 | Sin Azúcar:0"],
    ];

    const csvContent = "\ufeff" + [headers.join(","), ...rows.map((r) => r.map(x => `"${x.replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "plantilla_menu_vikotech.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/);
        if (lines.length <= 1) return;

        // Parse header
        const headerLine = lines[0];
        const cleanHeader = headerLine.replace(/^\ufeff/, "");
        const headers = parseCSVLine(cleanHeader);

        const catIdx = headers.indexOf("categoria_nombre");
        const nameIdx = headers.indexOf("platillo_nombre");
        const priceIdx = headers.indexOf("precio_base");
        const modsIdx = headers.indexOf("modificadores");

        if (catIdx === -1 || nameIdx === -1 || priceIdx === -1) {
          alert("Error: El archivo CSV no tiene el formato correcto. Columnas requeridas: categoria_nombre, platillo_nombre, precio_base.");
          return;
        }

        let importCount = 0;
        let categoriesCreated = 0;
        
        let tempCategories = [...menuCategories];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          const columns = parseCSVLine(line);
          if (columns.length < 3) continue;

          const categoryName = columns[catIdx]?.trim();
          const platilloName = columns[nameIdx]?.trim();
          const priceStr = columns[priceIdx]?.trim();
          const modsStr = modsIdx !== -1 ? columns[modsIdx]?.trim() : "";

          if (!categoryName || !platilloName || !priceStr) continue;

          const priceVal = parseFloat(priceStr);
          if (isNaN(priceVal)) continue;

          // Encontrar o crear categoría
          let catId = "";
          const existingCat = tempCategories.find(
            (c) => c.name.toLowerCase() === categoryName.toLowerCase()
          );

          if (existingCat) {
            catId = existingCat.id;
          } else {
            catId = addCategory(categoryName);
            tempCategories.push({
              id: catId,
              restaurant_id: restaurant.id,
              name: categoryName,
              is_active: true,
              created_at: new Date().toISOString()
            });
            categoriesCreated++;
          }

          // Parsear modificadores
          const modifiers: { modifier_name: string; extra_price: number }[] = [];
          if (modsStr) {
            const modPairs = modsStr.split("|");
            modPairs.forEach((pair) => {
              const parts = pair.split(":");
              const mName = parts[0]?.trim();
              const mPriceStr = parts[1]?.trim();
              if (mName) {
                const mPrice = mPriceStr ? parseFloat(mPriceStr) : 0.00;
                modifiers.push({
                  modifier_name: mName,
                  extra_price: isNaN(mPrice) ? 0.00 : mPrice
                });
              }
            });
          }

          // Añadir platillo
          addMenuItem({
            name: platilloName,
            base_price: priceVal,
            category_id: catId,
            is_available: true
          }, modifiers);

          importCount++;
        }

        alert(`¡Importación completada! Se agregaron ${importCount} platillos y se crearon ${categoriesCreated} categorías nuevas.`);
        e.target.value = "";
      } catch (err) {
        console.error("Error al procesar el archivo CSV:", err);
        alert("Ocurrió un error al procesar el archivo CSV. Por favor valida el formato.");
      }
    };
    reader.readAsText(file, "UTF-8");
  };

  const handleResetSystem = () => {
    if (confirm("¿Estás seguro de que deseas restablecer por completo la base de datos simulada? Se perderán todas las transacciones nuevas y se reiniciarán las comandas piloto.")) {
      resetDatabase();
      alert("Base de datos restablecida con datos semilla.");
      router.push("/");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row text-foreground select-none transition-colors duration-150">
      
      {/* Sidebar Clásico / Barra Superior en Móviles */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-card-border bg-card flex flex-col shrink-0 shadow-xs">
        
        {/* Info Admin & Selector de Tema */}
        <div className="p-4 md:p-6 border-b border-card-border flex flex-col justify-center bg-card">
          <div className="flex items-center justify-between mb-0 md:mb-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 md:w-10 md:h-10 bg-background border border-border rounded-xl flex items-center justify-center shadow-xs">
                <Settings className="w-4 h-4 md:w-5 md:h-5 text-ring animate-spin-slow" />
              </div>
              <div>
                <span className="text-xs md:text-sm font-black tracking-wide font-serif text-foreground uppercase">{restaurant.name}</span>
                <span className="text-[8px] md:text-[9px] text-foreground/50 block uppercase tracking-widest mt-0.5 font-bold">Admin Panel</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {/* Botón Cambiar Tema */}
              <button
                onClick={toggleTheme}
                className="touch-target p-2 bg-card hover:bg-background rounded-full border border-card-border flex items-center justify-center transition-all text-foreground active:scale-90 shadow-xs"
                title="Cambiar Tema"
              >
                {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-blue-600" />}
              </button>

              {/* Botón Logout alternativo en móvil */}
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="md:hidden touch-target p-2 bg-card hover:bg-crimson-500/10 hover:text-crimson-600 dark:hover:text-crimson-450 rounded-full border border-card-border hover:border-crimson-500/40 flex items-center justify-center transition-all text-foreground shadow-xs"
                title="Salir del Panel"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="hidden md:flex bg-background border border-card-border p-3 rounded-2xl items-center justify-between shadow-xs mt-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-sage-600 animate-pulse" />
              <span className="text-xs font-bold text-foreground truncate max-w-[120px]">{currentUser.name}</span>
            </div>
            <span className="text-[8px] bg-sage-500/10 text-sage-750 dark:text-sage-200 border border-sage-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold scale-90">
              {currentUser.role}
            </span>
          </div>
        </div>

        {/* Links Sidebar - Scrollable Horizontal en móviles */}
        <nav className="p-3 md:p-4 flex flex-row overflow-x-auto no-scrollbar gap-1.5 w-full md:flex-col md:space-y-1 bg-card/20 shrink-0">
          <button
            onClick={() => setActiveTab("kpis")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "kpis"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Ventas y Métricas</span>
          </button>

          <button
            onClick={() => setActiveTab("cash")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "cash"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Caja y Auditoría</span>
          </button>
          
          <button
            onClick={() => setActiveTab("menu")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "menu"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Editor de Menú</span>
          </button>

          <button
            onClick={() => setActiveTab("tables")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "tables"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>Distribución de Mesas</span>
          </button>

          <button
            onClick={() => setActiveTab("staff")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "staff"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Personal Operativo</span>
          </button>

          <button
            onClick={() => setActiveTab("system")}
            className={`touch-target px-3.5 py-2 md:w-full md:px-4 rounded-xl text-xs font-extrabold flex items-center gap-2 md:gap-3 transition-all border border-transparent whitespace-nowrap shrink-0 ${
              activeTab === "system"
                ? "bg-ring text-white font-black shadow-xs"
                : "text-foreground/70 hover:bg-background hover:border-card-border"
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Mantenimiento Local</span>
          </button>
        </nav>

        {/* Botón Logout (Solo Escritorio) */}
        <div className="hidden md:block p-4 border-t border-card-border">
          <button
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="touch-target w-full bg-background hover:bg-crimson-500/10 hover:text-crimson-600 dark:hover:text-crimson-450 rounded-xl border border-card-border hover:border-crimson-500/40 font-bold text-xs flex items-center justify-center gap-2 transition-all text-foreground shadow-xs"
          >
            <LogOut className="w-4 h-4" />
            Salir del Panel
          </button>
        </div>

      </aside>

      {/* Panel Principal */}
      <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-background transition-colors duration-150">
        
        {/* TAB 1: METRICAS MATE */}
        {activeTab === "kpis" && (
          <div className="space-y-8 animate-fade-in">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Resumen de Ventas Diario</h2>
              <p className="text-xs text-foreground/50 mt-1">Monitoreo relacional y analíticas operativas de la cafetería.</p>
            </div>
            
            {/* Widgets KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              
              {/* KPI 1: Venta Total */}
              <div className="bg-card border border-card-border p-6 rounded-[2rem] flex flex-col justify-between shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Ingresos Totales</span>
                  <div className="w-8 h-8 rounded-xl bg-background border border-card-border flex items-center justify-center shadow-xs">
                    <DollarSign className="w-4 h-4 text-ring" />
                  </div>
                </div>
                <div>
                  <span className="text-3xl font-black tracking-tight text-foreground font-mono">${totalSales.toFixed(2)} MXN</span>
                  <p className="text-[10px] text-foreground/40 mt-2 font-bold text-ring">Precios en pesos mexicanos ($ MXN)</p>
                </div>
              </div>

              {/* KPI 2: Cuentas Cerradas */}
              <div className="bg-card border border-card-border p-6 rounded-[2rem] flex flex-col justify-between shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Mesas Cobradas</span>
                  <div className="w-8 h-8 rounded-xl bg-background border border-card-border flex items-center justify-center shadow-xs">
                    <ShoppingBag className="w-4 h-4 text-ring" />
                  </div>
                </div>
                <div>
                  <span className="text-3xl font-black tracking-tight text-foreground font-mono">{completedOrdersCount}</span>
                  <p className="text-[10px] text-foreground/40 mt-2">Tickets emitidos</p>
                </div>
              </div>

              {/* KPI 3: Promedio */}
              <div className="bg-card border border-card-border p-6 rounded-[2rem] flex flex-col justify-between shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Ticket Promedio</span>
                  <div className="w-8 h-8 rounded-xl bg-background border border-card-border flex items-center justify-center shadow-xs">
                    <DollarSign className="w-4 h-4 text-ring" />
                  </div>
                </div>
                <div>
                  <span className="text-3xl font-black tracking-tight text-foreground font-mono">${averageTicket.toFixed(2)} MXN</span>
                  <p className="text-[10px] text-foreground/40 mt-2">Promedio de consumo por mesa ($ MXN)</p>
                </div>
              </div>

              {/* KPI 4: Platos Servidos */}
              <div className="bg-card border border-card-border p-6 rounded-[2rem] flex flex-col justify-between shadow-xs">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-foreground/50">Servido KDS</span>
                  <div className="w-8 h-8 rounded-xl bg-background border border-card-border flex items-center justify-center shadow-xs">
                    <Coffee className="w-4 h-4 text-ring" />
                  </div>
                </div>
                <div>
                  <span className="text-3xl font-black tracking-tight text-foreground font-mono">{servedItemsCount}</span>
                  <p className="text-[10px] text-foreground/40 mt-2">Platos despachados</p>
                </div>
              </div>

            </div>

            {/* Listado de Últimas Cuentas Mate */}
            <div className="space-y-4 max-w-4xl">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/60">Transacciones de Caja Recientes</h3>
              
              {orders.filter(o => o.status === "paid").length === 0 ? (
                <p className="text-xs text-foreground/40 italic bg-card p-6 rounded-[1.8rem] text-center border border-card-border shadow-xs">No hay ventas registradas el día de hoy.</p>
              ) : (
                <div className="bg-card border border-card-border rounded-[1.8rem] overflow-hidden shadow-xs">
                  <div className="grid grid-cols-3 md:grid-cols-[100px_120px_140px_1fr_100px] gap-2 md:gap-4 p-4 border-b border-card-border text-[10px] font-bold text-foreground/50 bg-background/50 uppercase tracking-widest">
                    <span>Comanda</span>
                    <span className="hidden md:block">Mesa / Hora</span>
                    <span className="hidden md:block">Atendió</span>
                    <span className="hidden md:block">Productos</span>
                    <span className="md:hidden">Mesa / Detalle</span>
                    <span className="text-right">Total</span>
                  </div>

                  <div className="divide-y divide-card-border">
                    {orders
                      .filter((o) => o.status === "paid")
                      .map((order) => {
                        const waiter = users.find((u) => u.id === order.waiter_id);
                        const table = tables.find((t) => t.id === order.table_id);
                        
                        // Consolidar productos cobrados
                        const itemsInOrder = orderItems.filter((oi) => oi.order_id === order.id && oi.status !== "cancelled");
                        const itemCounts: { [name: string]: number } = {};
                        itemsInOrder.forEach((oi) => {
                           const menuItem = menuItems.find((mi) => mi.id === oi.item_id);
                           if (menuItem) {
                             itemCounts[menuItem.name] = (itemCounts[menuItem.name] || 0) + 1;
                           }
                        });
                        
                        const consolidatedProducts = Object.entries(itemCounts)
                          .map(([name, count]) => `${count}x ${name}`)
                          .join(", ");

                        const isExpanded = expandedOrderId === order.id;

                        return (
                          <div 
                            key={order.id} 
                            className={`flex flex-col border-b border-card-border last:border-b-0 ${isExpanded ? "bg-background/25" : ""}`}
                          >
                            {/* Fila Resumida (Hacer clic para expandir/colapsar) */}
                            <div 
                              onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                              className="grid grid-cols-3 md:grid-cols-[100px_120px_140px_1fr_100px] gap-2 md:gap-4 p-4 text-xs font-bold text-foreground hover:bg-background/80 transition-all items-center cursor-pointer select-none"
                            >
                              <span className="font-extrabold text-foreground font-serif">#{order.id.slice(-4).toUpperCase()}</span>
                              
                              {/* Desktop-only columns */}
                              <div className="hidden md:block">
                                <span className="block text-foreground">{table?.table_number || "Mesa N/A"}</span>
                                <span className="font-mono text-[10px] text-foreground/40">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              <span className="hidden md:block text-foreground/80 truncate">{waiter?.name || "Administración"}</span>
                              <span className="hidden md:block text-foreground/60 text-[11px] font-normal truncate" title={consolidatedProducts}>
                                {consolidatedProducts || "Sin productos"}
                              </span>

                              {/* Mobile-only summary column */}
                              <div className="md:hidden">
                                <span className="block text-foreground text-xs">{table?.table_number || "Mesa N/A"}</span>
                                <span className="font-mono text-[9px] text-foreground/40 block mt-0.5">{new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>

                              <div className="flex justify-end items-center gap-2">
                                <span className="font-mono font-black text-sage-600 dark:text-sage-200">${order.total_amount.toFixed(2)} MXN</span>
                                <span className={`text-[10px] text-foreground/30 font-light transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`}>
                                  ▼
                                </span>
                              </div>
                            </div>

                            {/* Desglose Detallado de Comanda en Acordeón */}
                            {isExpanded && (
                              <div className="bg-background/55 p-5 border-t border-card-border space-y-4 animate-fade-in text-xs font-bold">
                                <div className="flex justify-between items-center text-[10px] text-foreground/50 uppercase tracking-widest border-b border-card-border pb-2.5">
                                  <span>Ticket de Venta Detallado</span>
                                  <span>ID: {order.id.toUpperCase()}</span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  {/* Izquierda: Desglose de platillos */}
                                  <div className="space-y-2 border-r border-card-border pr-6">
                                    <span className="text-[10px] uppercase tracking-wider text-foreground/45 block mb-2">Artículos del Pedido</span>
                                    <div className="divide-y divide-card-border/50 max-h-48 overflow-y-auto pr-2">
                                      {itemsInOrder.map((oi, idx) => {
                                        const menuItem = menuItems.find((mi) => mi.id === oi.item_id);
                                        return (
                                          <div key={oi.id + "-" + idx} className="flex justify-between items-start py-2">
                                            <div>
                                              <span className="text-foreground text-xs">{menuItem?.name || "Plato Desconocido"}</span>
                                              {oi.notes && (
                                                <span className="block text-[9px] text-terracotta-600 dark:text-terracotta-400 font-semibold italic mt-0.5">
                                                  * {oi.notes}
                                                </span>
                                              )}
                                            </div>
                                            <span className="font-mono text-foreground/70">${menuItem?.base_price.toFixed(2) || "0.00"} MXN</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {/* Derecha: Datos de facturación interna / Métricas */}
                                  <div className="space-y-4 flex flex-col justify-between">
                                    <div className="space-y-2 text-[11px]">
                                      <div className="flex justify-between">
                                        <span className="text-foreground/50">Mesa relacionada:</span>
                                        <span className="text-foreground font-black">{table?.table_number || "Sin Mesa"}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-foreground/50">Personal de atención:</span>
                                        <span className="text-foreground">{waiter?.name || "Administración"} <span className="text-[8px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded bg-background border border-card-border text-foreground/60 ml-1">{waiter?.role === "cashier" ? "Cajero" : "Mesero"}</span></span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-foreground/50">Hora de cobro:</span>
                                        <span className="font-mono text-foreground">{new Date(order.created_at).toLocaleTimeString()}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-foreground/50">Fecha de servicio:</span>
                                        <span className="font-mono text-foreground">{new Date(order.created_at).toLocaleDateString()}</span>
                                      </div>
                                    </div>

                                    <div className="bg-background/80 border border-card-border p-3.5 rounded-2xl flex justify-between items-center shadow-xs">
                                      <span className="uppercase tracking-widest text-[9px] text-foreground/60 font-black">Total Facturado</span>
                                      <span className="font-mono text-sage-600 dark:text-sage-200 text-base font-black">${order.total_amount.toFixed(2)} MXN</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: MENU CRUD EDITOR */}
        {activeTab === "menu" && (
          <div className="space-y-8 animate-fade-in max-w-5xl">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Editor de Menú e Insumos</h2>
              <p className="text-xs text-foreground/50 mt-1">Crea platillos, gestiona categorías y bloquea ingredientes agotados. Precios en pesos mexicanos ($ MXN).</p>
            </div>

            {/* Carga y Respaldo Masivo (CSV / Excel) */}
            <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-ring">Carga Masiva de Menú (Excel / CSV)</h3>
                  <p className="text-[10px] text-foreground/50 mt-1">Descarga la plantilla, edítala en Excel e impórtala para crear platillos y modificadores en bloque.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={downloadCSVTemplate}
                    type="button"
                    className="touch-target px-4 py-2 bg-background hover:bg-card border border-card-border hover:border-ring text-foreground text-xs font-bold rounded-xl transition-all active:scale-95 shadow-xs flex items-center gap-2"
                  >
                    Descargar Plantilla
                  </button>
                  <button
                    onClick={exportMenuToCSV}
                    type="button"
                    className="touch-target px-4 py-2 bg-background hover:bg-card border border-card-border hover:border-ring text-foreground text-xs font-bold rounded-xl transition-all active:scale-95 shadow-xs flex items-center gap-2"
                  >
                    Exportar CSV
                  </button>
                </div>
              </div>

              <div className="border-t border-card-border/50 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50 block">Importar Archivo CSV</label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleImportCSV}
                    className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-2.5 text-xs text-foreground focus:outline-none focus:border-ring transition-all file:mr-4 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[10px] file:font-black file:uppercase file:tracking-wider file:bg-ring/10 file:text-ring hover:file:bg-ring/20 file:cursor-pointer"
                  />
                </div>
                <div className="bg-background/40 border border-card-border p-3.5 rounded-2xl text-[10px] font-bold text-foreground/60 leading-normal space-y-1">
                  <p className="text-foreground uppercase tracking-wider text-[9px] font-black text-ring">Formato del CSV:</p>
                  <p>Columnas: <code className="bg-background border border-border px-1 py-0.5 rounded font-mono">categoria_nombre, platillo_nombre, precio_base, modificadores</code></p>
                  <p>Modificadores: <code className="bg-background border border-border px-1 py-0.5 rounded font-mono">Nombre:Precio | Nombre2:Precio2</code></p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* CRUD Platillos */}
              <div className="lg:col-span-2 space-y-6">
                
                {/* Formulario */}
                <form onSubmit={handleCreateMenuItem} className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-ring mb-2">Crear Nuevo Platillo</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Nombre del Plato</label>
                      <input
                        type="text"
                        required
                        value={newItemName}
                        onChange={(e) => setNewItemName(e.target.value)}
                        placeholder="Ej: Croissant Aux Amandes"
                        className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all shadow-xs"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Precio Base ($)</label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={newItemPrice}
                        onChange={(e) => setNewItemPrice(e.target.value)}
                        placeholder="Ej: 3.50"
                        className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all font-mono shadow-xs"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Categoría</label>
                    <select
                      required
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground focus:outline-none focus:border-ring transition-all shadow-xs"
                    >
                      <option value="" disabled>Seleccionar Categoría...</option>
                      {menuCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Modificadores / Opciones Configurables */}
                  <div className="border-t border-card-border/50 pt-4 mt-2 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="text-[9px] font-black uppercase tracking-widest text-ring">Opciones y Modificadores (Opcional)</h4>
                      <span className="text-[8px] text-foreground/45 uppercase tracking-wider font-extrabold">{modifiersList.length} agregados</span>
                    </div>

                    {/* Inputs de Opciones */}
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_100px_48px] gap-2.5 items-end">
                      <div className="space-y-1.5">
                        <label className="text-[8px] font-black uppercase tracking-wider text-foreground/45">Nombre de Opción / Modificador</label>
                        <input
                          type="text"
                          value={modNameInput}
                          onChange={(e) => setModNameInput(e.target.value)}
                          placeholder="Ej: Pan Integral, Queso Extra"
                          className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-2.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[8px] font-black uppercase tracking-wider text-foreground/45">Precio Extra</label>
                        <input
                          type="number"
                          step="0.01"
                          value={modPriceInput}
                          onChange={(e) => setModPriceInput(e.target.value)}
                          placeholder="+$0.00"
                          className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-2.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring font-mono transition-all"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleAddModifierToList}
                        className="touch-target h-[38px] bg-background hover:bg-card border border-card-border hover:border-ring rounded-xl flex items-center justify-center text-foreground active:scale-95 transition-all shadow-xs"
                        title="Añadir opción"
                      >
                        <Plus className="w-4 h-4 text-ring" />
                      </button>
                    </div>

                    {/* Lista Temporal de Modificadores */}
                    {modifiersList.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {modifiersList.map((mod, idx) => (
                          <div
                            key={idx}
                            className="bg-background border border-card-border pl-3 pr-2 py-1 rounded-full flex items-center gap-2 text-[10px] font-bold text-foreground/80 shadow-xs"
                          >
                            <span>{mod.modifier_name}</span>
                            <span className="text-[9px] text-foreground/50 font-mono font-bold">
                              {mod.extra_price > 0 ? `(+$${mod.extra_price.toFixed(2)} MXN)` : "(Gratis)"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveModifierFromList(idx)}
                              className="w-4 h-4 bg-card hover:bg-crimson-500/10 text-foreground hover:text-crimson-600 rounded-full flex items-center justify-center transition-all text-[8px] font-extrabold"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="touch-target w-full bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Registrar en Menú
                  </button>
                </form>

                {/* Listado */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/55">Platillos del Menú</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {menuItems.map((item) => {
                      const cat = menuCategories.find((c) => c.id === item.category_id);
                      return (
                        <div
                          key={item.id}
                          className="bg-card border border-card-border p-4 rounded-[1.8rem] flex justify-between items-center shadow-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-foreground">{item.name}</span>
                              {!item.is_available && (
                                <span className="text-[8px] bg-crimson-100 text-crimson-700 dark:bg-crimson-950/20 dark:text-crimson-500 border border-crimson-200 dark:border-crimson-900/20 px-1.5 py-0.5 rounded font-black uppercase tracking-widest scale-90">
                                  Agotado
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] text-foreground/50 uppercase tracking-wider block mt-1">
                              {cat?.name || "Sin categoría"}
                            </span>
                            
                            {/* Mostrar modificadores asociados */}
                            {(() => {
                              const mods = itemModifiers.filter((m) => m.item_id === item.id);
                              if (mods.length === 0) return null;
                              return (
                                <div className="flex flex-wrap gap-1 mt-2 max-w-[240px]">
                                  {mods.map((m) => (
                                    <span
                                      key={m.id}
                                      className={`text-[8px] px-1.5 py-0.2 rounded border font-extrabold uppercase tracking-tight ${
                                        m.is_available !== false
                                          ? "bg-background border-card-border text-foreground/60"
                                          : "bg-crimson-100/10 dark:bg-crimson-950/10 border-crimson-200/30 dark:border-crimson-900/20 text-crimson-500/80 line-through"
                                      }`}
                                      title={m.is_available !== false ? "Disponible" : "Agotado en Cocina"}
                                    >
                                      {m.modifier_name} {m.extra_price > 0 && `(+$${m.extra_price.toFixed(2)} MXN)`}
                                    </span>
                                  ))}
                                </div>
                              );
                            })()}

                            <span className="text-xs font-mono font-black text-foreground mt-2 block">
                              ${item.base_price.toFixed(2)} MXN
                            </span>
                          </div>

                          <div className="flex gap-2">
                            {/* Toggle availability */}
                            <button
                              onClick={() => handleToggleAvailability(item.id, item.is_available)}
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all shadow-xs ${
                                item.is_available
                                  ? "bg-background hover:bg-card border-card-border text-foreground"
                                  : "bg-crimson-100 border border-crimson-200 hover:bg-crimson-200 dark:bg-crimson-950/20 dark:border-crimson-900/40 text-crimson-600 dark:text-crimson-500 font-bold"
                              }`}
                              title={item.is_available ? "Marcar Agotado (Sold Out)" : "Marcar Disponible"}
                            >
                              <Power className="w-4 h-4" />
                            </button>
                            
                            {/* Eliminar */}
                            <button
                              onClick={() => deleteMenuItem(item.id)}
                              className="w-10 h-10 bg-background hover:bg-crimson-500/10 text-foreground hover:text-crimson-600 border border-card-border rounded-xl flex items-center justify-center transition-all shadow-xs"
                            >
                              <Trash2 className="w-4.5 h-4.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

              {/* CRUD Categorías */}
              <div className="space-y-6">
                
                {/* Crear Categoría */}
                <form onSubmit={handleCreateCategory} className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-ring mb-2">Crear Categoría</h3>
                  
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Nombre de Categoría</label>
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Ej: Panes Artesanos"
                      className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all shadow-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="touch-target w-full bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Añadir Categoría
                  </button>
                </form>

                {/* Listado Categorías */}
                <div className="space-y-4">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/55">Categorías Activas</h3>
                  <div className="space-y-2">
                    {menuCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className="bg-card border border-card-border p-4 rounded-xl flex justify-between items-center shadow-xs"
                      >
                        <span className={`text-xs font-bold ${cat.is_active ? "text-foreground" : "text-foreground/45 line-through"}`}>
                          {cat.name}
                        </span>

                        <button
                          onClick={() => handleToggleCategoryActive(cat.id, cat.is_active)}
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all shadow-xs ${
                            cat.is_active
                              ? "bg-background hover:bg-card border-card-border text-foreground"
                              : "bg-crimson-100 border border-crimson-250 text-crimson-600 dark:text-crimson-500 font-bold"
                          }`}
                          title={cat.is_active ? "Desactivar" : "Activar"}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* TAB 2.5: GESTIÓN DE MESAS */}
        {activeTab === "tables" && (
          <div className="space-y-8 animate-fade-in max-w-5xl">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Distribución y Gestión de Mesas</h2>
              <p className="text-xs text-foreground/50 mt-1">Crea o elimina mesas físicas para el plano interactivo del mesero (POS).</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Sección Izquierda: Formulario Crear Mesa */}
              <div className="lg:col-span-1 space-y-6">
                <form onSubmit={handleCreateTable} className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-ring mb-2">Crear Nueva Mesa</h3>
                  
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Identificador de Mesa</label>
                    <input
                      type="text"
                      required
                      value={newTableNumber}
                      onChange={(e) => setNewTableNumber(e.target.value)}
                      placeholder="Ej: Mesa 10, VIP 2, Terraza 4"
                      className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all shadow-xs"
                    />
                    <p className="text-[8px] text-foreground/45 uppercase tracking-wider font-extrabold mt-1">
                      Sugerencia: Usa nombres cortos e intuitivos para que el mesero los identifique de inmediato.
                    </p>
                  </div>

                  <button
                    type="submit"
                    className="touch-target w-full bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    Registrar Mesa
                  </button>
                </form>

                {/* Resumen del Plano */}
                <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-3.5 shadow-xs text-xs font-bold text-foreground/75">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-foreground/45">Información de Distribución</h4>
                  <div className="space-y-2 font-medium">
                    <div className="flex justify-between">
                      <span className="text-foreground/50">Total Mesas Registradas:</span>
                      <span className="text-foreground font-black">{tables.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/50">Mesas Libres:</span>
                      <span className="text-sage-650 dark:text-sage-350 font-black">{tables.filter(t => t.current_status === "empty").length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/50">Mesas Ocupadas:</span>
                      <span className="text-terracotta-600 dark:text-terracotta-400 font-black">{tables.filter(t => t.current_status === "occupied").length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-foreground/50">Mesas Pendientes de Limpieza:</span>
                      <span className="text-coffee-600 dark:text-coffee-450 font-black">{tables.filter(t => t.current_status === "dirty").length}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Sección Derecha: Mosaico de Mesas Operativas */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/55">Plano y Mesas Operativas</h3>
                
                {tables.length === 0 ? (
                  <div className="bg-card border border-card-border rounded-[2.2rem] p-12 text-center py-20">
                    <Grid className="w-12 h-12 text-foreground/20 mx-auto mb-3" />
                    <span className="text-xs font-black uppercase tracking-widest text-foreground/50 block">No hay mesas en el sistema</span>
                    <p className="text-[10px] text-foreground/45 mt-1">Crea tu primera mesa en el formulario de la izquierda para comenzar a tomar pedidos.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {tables.map((table) => {
                      const statusLabels = {
                        empty: "Libre",
                        occupied: "En Servicio",
                        dirty: "Sucia"
                      };
                      const statusColors = {
                        empty: "bg-sage-600/10 border-sage-500/20 text-sage-700 dark:text-sage-200",
                        occupied: "bg-terracotta-500/10 border-terracotta-500/20 text-terracotta-700 dark:text-terracotta-300 font-extrabold animate-cozy-pulse",
                        dirty: "bg-coffee-500/10 border-coffee-500/20 text-coffee-700 dark:text-coffee-350"
                      };

                      return (
                        <div
                          key={table.id}
                          className="bg-card border border-card-border p-5 rounded-[1.8rem] flex flex-col justify-between items-start min-h-[140px] shadow-xs"
                        >
                          <div>
                            <span className="font-serif text-base font-black text-foreground block mb-2">
                              {table.table_number}
                            </span>
                            <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border block w-fit ${statusColors[table.current_status]}`}>
                              {statusLabels[table.current_status]}
                            </span>
                          </div>

                          <div className="w-full flex justify-between items-center border-t border-card-border/50 pt-3 mt-4 select-none">
                            <span className="text-[8px] font-mono text-foreground/45 uppercase tracking-widest">
                              ID: {table.id.toUpperCase().slice(-5)}
                            </span>
                            
                            <button
                              onClick={() => {
                                if (confirm(`¿Estás seguro de que deseas eliminar permanentemente la mesa ${table.table_number}?`)) {
                                  deleteTable(table.id);
                                }
                              }}
                              className="w-7 h-7 bg-background hover:bg-crimson-500/10 text-foreground hover:text-crimson-600 border border-card-border rounded-lg flex items-center justify-center transition-all shadow-xs"
                              title="Eliminar Mesa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: PERSONAL */}
        {activeTab === "staff" && (
          <div className="space-y-8 animate-fade-in max-w-4xl">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Gestión de Personal</h2>
              <p className="text-xs text-foreground/50 mt-1">Registra camareros o baristas para los terminales de PIN.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Registrar Empleado */}
              <form onSubmit={handleCreateUser} className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 self-start shadow-xs">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-ring mb-2">Nuevo Empleado</h3>
                
                <div className="space-y-2">
                  <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Nombre Completo</label>
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Ej: Daniel el Barista"
                    className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all shadow-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Rol Operativo</label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                      className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground focus:outline-none focus:border-ring transition-all shadow-xs"
                    >
                      <option value="waiter">Mesero</option>
                      <option value="cashier">Cajero</option>
                      <option value="kitchen">Barra/Cocina</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">PIN (5 Dígitos)</label>
                    <input
                      type="text"
                      maxLength={5}
                      pattern="\d{5}"
                      required
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value.replace(/\D/g, ""))}
                      placeholder="Ej: 55555"
                      className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all font-mono tracking-widest shadow-xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="touch-target w-full bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
                >
                  <UserPlus className="w-4 h-4" />
                  Registrar Personal
                </button>
              </form>

              {/* Listado Personal */}
              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-foreground/55">Personal Registrado</h3>
                <div className="space-y-2">
                  {users.map((u) => {
                    const isEditingProfile = editingUserId === u.id;
                    const isEditingPinOnly = editingUserPinId === u.id;
                    
                    return (
                      <div
                        key={u.id}
                        className="bg-card border border-card-border p-5 rounded-[1.8rem] flex flex-col justify-between shadow-xs transition-all duration-150"
                      >
                        {isEditingProfile ? (
                          /* Formulario de edición completa de perfil */
                          <div className="space-y-4 w-full">
                            <h4 className="text-[10px] font-black uppercase tracking-widest text-ring">Editar Perfil de Empleado</h4>
                            
                            <div className="space-y-2">
                              <label className="text-[8px] font-black uppercase tracking-widest text-foreground/40">Nombre Completo</label>
                              <input
                                type="text"
                                value={editUserName}
                                onChange={(e) => setEditUserName(e.target.value)}
                                className="w-full bg-background border border-card-border hover:border-ring rounded-lg p-2.5 text-xs text-foreground focus:outline-none focus:border-ring transition-all"
                                placeholder="Nombre completo..."
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-2">
                                <label className="text-[8px] font-black uppercase tracking-widest text-foreground/40">Rol Operativo</label>
                                <select
                                  value={editUserRole}
                                  onChange={(e) => setEditUserRole(e.target.value as UserRole)}
                                  className="w-full bg-background border border-card-border hover:border-ring rounded-lg p-2.5 text-xs text-foreground focus:outline-none focus:border-ring transition-all"
                                >
                                  <option value="waiter">Mesero</option>
                                  <option value="cashier">Cajero</option>
                                  <option value="kitchen">Barra/Cocina</option>
                                  <option value="admin">Administrador</option>
                                </select>
                              </div>

                              <div className="space-y-2">
                                <label className="text-[8px] font-black uppercase tracking-widest text-foreground/40">PIN (Opcional - 5 Dígitos)</label>
                                <input
                                  type="text"
                                  maxLength={5}
                                  value={editUserPin}
                                  onChange={(e) => setEditUserPin(e.target.value.replace(/\D/g, ""))}
                                  className="w-full bg-background border border-card-border hover:border-ring rounded-lg p-2.5 text-xs text-foreground font-mono focus:outline-none focus:border-ring transition-all tracking-widest"
                                  placeholder="Mantener anterior"
                                />
                              </div>
                            </div>

                            <div className="flex gap-2 justify-end pt-2">
                              <button
                                onClick={() => setEditingUserId(null)}
                                className="px-3.5 py-2 bg-background border border-card-border hover:bg-crimson-500/10 hover:text-crimson-600 rounded-xl text-xs font-extrabold transition-all active:scale-95"
                              >
                                Cancelar
                              </button>
                              <button
                                onClick={() => handleSaveProfile(u.id)}
                                className="px-4 py-2 bg-sage-600 hover:bg-sage-700 text-white rounded-xl text-xs font-extrabold transition-all active:scale-95 shadow-xs"
                              >
                                Guardar Cambios
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Vista estática del empleado con botones rápidos */
                          <div className="flex justify-between items-center w-full">
                            <div>
                              <span className="text-xs font-bold text-foreground block">{u.name}</span>
                              <div className="flex gap-2 items-center mt-1.5">
                                <span className={`text-[8px] px-2 py-0.5 rounded font-black tracking-wider uppercase ${
                                  u.role === "waiter"
                                    ? "bg-sage-500/10 text-sage-750 dark:text-sage-200 border border-sage-500/15"
                                    : u.role === "kitchen"
                                    ? "bg-terracotta-500/10 text-terracotta-700 dark:text-terracotta-200 border border-terracotta-500/15"
                                    : u.role === "cashier"
                                    ? "bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/15"
                                    : u.role === "admin"
                                    ? "bg-purple-500/10 text-purple-700 dark:text-purple-400 border border-purple-500/15"
                                    : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/15"
                                }`}>
                                  {u.role === "kitchen" ? "barra/cocina" : u.role === "cashier" ? "cajero" : u.role}
                                </span>
                                <span className="text-[9px] font-mono text-foreground/40">PIN: HASHED</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {/* Botón rápido de PIN */}
                              {isEditingPinOnly ? (
                                <div className="flex items-center gap-1.5 bg-background border border-card-border p-1 rounded-xl shadow-xs">
                                  <input
                                    type="text"
                                    maxLength={5}
                                    pattern="\d{5}"
                                    value={newUserPinInput}
                                    onChange={(e) => setNewUserPinInput(e.target.value.replace(/\D/g, ""))}
                                    placeholder="PIN"
                                    className="w-16 bg-transparent border-none rounded-lg px-2 py-1 text-xs font-mono tracking-widest text-center focus:outline-none focus:ring-0 text-foreground"
                                    autoFocus
                                  />
                                  <button
                                    onClick={() => handleSavePin(u.id)}
                                    className="w-7 h-7 bg-sage-600 hover:bg-sage-700 text-white rounded-lg flex items-center justify-center transition-all shadow-xs"
                                    title="Guardar PIN"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => setEditingUserPinId(null)}
                                    className="w-7 h-7 bg-card hover:bg-crimson-500/10 text-foreground hover:text-crimson-600 border border-card-border rounded-lg flex items-center justify-center transition-all shadow-xs"
                                    title="Cancelar"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  {/* Botón cambiar PIN */}
                                  <button
                                    onClick={() => {
                                      setEditingUserPinId(u.id);
                                      setNewUserPinInput("");
                                    }}
                                    className="w-10 h-10 bg-background hover:bg-ring/10 text-foreground hover:text-ring border border-card-border rounded-xl flex items-center justify-center transition-all shadow-xs"
                                    title="Cambiar PIN rápido"
                                  >
                                    <Key className="w-4 h-4" />
                                  </button>
                                  
                                  {/* Botón Editar Perfil completo */}
                                  <button
                                    onClick={() => {
                                      setEditingUserId(u.id);
                                      setEditUserName(u.name);
                                      setEditUserRole(u.role);
                                      setEditUserPin("");
                                    }}
                                    className="w-10 h-10 bg-background hover:bg-ring/10 text-foreground hover:text-ring border border-card-border rounded-xl flex items-center justify-center transition-all shadow-xs"
                                    title="Editar Perfil"
                                  >
                                    <Settings className="w-4 h-4" />
                                  </button>
                                </>
                              )}

                              {u.id !== currentUser.id && u.role !== "owner" && (
                                <button
                                  onClick={() => deleteUser(u.id)}
                                  className="w-10 h-10 bg-background hover:bg-crimson-500/10 text-foreground hover:text-crimson-600 border border-card-border rounded-xl flex items-center justify-center transition-all shadow-xs"
                                  title="Eliminar Empleado"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3.5: CORTE DE CAJA Y AUDITORÍA */}
        {activeTab === "cash" && (
          <div className="space-y-8 animate-fade-in max-w-5xl">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Corte de Caja y Auditoría Antifraude</h2>
              <p className="text-xs text-foreground/50 mt-1">Supervisa flujos de efectivo, realiza cortes X/Z y audita anulaciones de comandas.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Columna Izquierda: Estado de Caja Activa / Formulario */}
              <div className="space-y-6 lg:col-span-1">
                {(() => {
                  const activeSession = cashSessions.find((s) => s.status === "open");
                  
                  if (activeSession) {
                    // Calcular ventas del turno actual
                    const sessionOrders = orders.filter(
                      (o) =>
                        o.status === "paid" &&
                        new Date(o.created_at).getTime() >= new Date(activeSession.opened_at).getTime()
                    );
                    const expectedSales = sessionOrders.reduce((sum, o) => sum + o.total_amount, 0);
                    const expectedTotal = activeSession.opening_balance + expectedSales;
                    const openerUser = users.find((u) => u.id === activeSession.opened_by);

                    return (
                      <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-6 shadow-xs relative overflow-hidden">
                        {/* Glowing Indicator */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-sage-500 animate-pulse" />

                        <div className="flex justify-between items-center">
                          <h3 className="text-[10px] font-black uppercase tracking-widest text-ring">Caja Activa (Corte X)</h3>
                          <span className="text-[8px] bg-sage-500/10 text-sage-750 dark:text-sage-350 border border-sage-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold animate-pulse">
                            Abierta
                          </span>
                        </div>

                        <div className="space-y-4 text-xs font-bold text-foreground/70">
                          <div className="bg-background border border-card-border p-3.5 rounded-xl space-y-1.5 font-medium">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-foreground/40 uppercase tracking-widest font-black">Cajero / Operador:</span>
                              <span className="text-foreground font-bold">{openerUser?.name || "Administrador"}</span>
                            </div>
                            <div className="flex justify-between text-[10px]">
                              <span className="text-foreground/40 uppercase tracking-widest font-black">Apertura:</span>
                              <span className="text-foreground font-mono">{new Date(activeSession.opened_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} ({new Date(activeSession.opened_at).toLocaleDateString()})</span>
                            </div>
                          </div>

                          <div className="divide-y divide-card-border/50 font-medium">
                            <div className="flex justify-between py-2">
                              <span className="text-foreground/50">Fondo Inicial:</span>
                              <span className="text-foreground font-mono font-bold">${activeSession.opening_balance.toFixed(2)} MXN</span>
                            </div>
                            <div className="flex justify-between py-2">
                              <span className="text-foreground/50">Ventas Registradas:</span>
                              <span className="text-foreground font-mono font-bold">${expectedSales.toFixed(2)} MXN</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-card-border/50">
                              <span className="text-foreground/50">Tickets del Turno:</span>
                              <span className="text-foreground font-bold">{sessionOrders.length} ticket(s)</span>
                            </div>
                          </div>

                          <div className="bg-background border border-card-border p-4 rounded-2xl flex justify-between items-center shadow-xs">
                            <span className="text-[9px] uppercase tracking-widest font-black text-ring">Saldo Esperado (Corte X)</span>
                            <span className="text-lg font-black font-mono text-foreground">${expectedTotal.toFixed(2)} MXN</span>
                          </div>
                        </div>

                        {/* Formulario de Corte Z / Arqueo */}
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const closingVal = parseFloat(cashClosingBalance);
                            if (isNaN(closingVal) || closingVal < 0) {
                              alert("Ingrese un monto de arqueo físico válido.");
                              return;
                            }
                            const report = closeCashSession(closingVal);
                            setCashDifferenceInfo({ expected: report.expected, difference: report.difference });
                            setCashClosingBalance("");
                            alert(`¡Corte Z ejecutado con éxito! Diferencia de caja: $${report.difference.toFixed(2)} MXN.`);
                          }}
                          className="border-t border-card-border/50 pt-5 space-y-4"
                        >
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-ring">Ejecutar Arqueo y Cierre (Corte Z)</h4>
                          
                          <div className="space-y-2">
                            <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Efectivo Real en Caja ($ MXN)</label>
                            <input
                              type="number"
                              step="0.01"
                              required
                              placeholder="Ej: 1250.00"
                              value={cashClosingBalance}
                              onChange={(e) => setCashClosingBalance(e.target.value)}
                              className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 font-mono focus:outline-none focus:border-ring transition-all"
                            />
                            <p className="text-[8px] text-foreground/45 leading-normal uppercase tracking-wider font-extrabold">
                              Cuenta el efectivo físico de la caja registradora e ingresa el total exacto en pesos mexicanos.
                            </p>
                          </div>

                          <button
                            type="submit"
                            className="touch-target w-full bg-crimson-600 hover:bg-crimson-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs py-3"
                          >
                            🔒 Registrar Corte Z y Cerrar Caja
                          </button>
                        </form>
                      </div>
                    );
                  } else {
                    return (
                      <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-6 shadow-xs relative overflow-hidden">
                        {/* Status closed indicator */}
                        <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-500" />

                        <div className="flex justify-between items-center">
                          <h3 className="text-[10px] font-black uppercase tracking-widest text-ring">Caja Cerrada (Corte Z Activo)</h3>
                          <span className="text-[8px] bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold">
                            Cerrada
                          </span>
                        </div>

                        {cashDifferenceInfo && (
                          <div className="bg-background border border-card-border p-4 rounded-2xl text-[10px] leading-normal font-bold space-y-1.5 shadow-xs">
                            <span className="text-ring uppercase tracking-widest text-[9px] block">Último Reporte de Cierre:</span>
                            <div className="flex justify-between font-medium">
                              <span className="text-foreground/50">Monto Esperado:</span>
                              <span className="text-foreground font-mono font-bold">${cashDifferenceInfo.expected.toFixed(2)} MXN</span>
                            </div>
                            <div className="flex justify-between font-medium">
                              <span className="text-foreground/50">Diferencia / Desfase:</span>
                              <span className={`font-mono font-black ${
                                cashDifferenceInfo.difference < 0 
                                  ? "text-crimson-600 dark:text-crimson-500" 
                                  : "text-sage-650 dark:text-sage-350"
                              }`}>
                                ${cashDifferenceInfo.difference.toFixed(2)} MXN
                              </span>
                            </div>
                          </div>
                        )}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const val = parseFloat(cashOpeningBalance);
                            if (isNaN(val) || val < 0) {
                              alert("Por favor ingrese un fondo de caja válido.");
                              return;
                            }
                            openCashSession(val);
                            setCashOpeningBalance("");
                            setCashDifferenceInfo(null);
                          }}
                          className="space-y-4"
                        >
                          <h4 className="text-[10px] font-black uppercase tracking-widest text-ring">Declarar Apertura de Caja</h4>
                          <div className="space-y-2">
                            <label className="text-[9px] font-black uppercase tracking-widest text-foreground/50">Fondo Inicial ($ MXN)</label>
                            <input
                              type="number"
                              step="0.01"
                              required
                              placeholder="Ej: 1000.00"
                              value={cashOpeningBalance}
                              onChange={(e) => setCashOpeningBalance(e.target.value)}
                              className="w-full bg-background border border-card-border hover:border-ring rounded-xl p-3.5 text-xs text-foreground placeholder-foreground/30 font-mono focus:outline-none focus:border-ring transition-all"
                            />
                            <p className="text-[8px] text-foreground/45 leading-normal uppercase tracking-wider font-extrabold">
                              Ingrese el efectivo de reserva asignado para dar cambio a los clientes.
                            </p>
                          </div>

                          <button
                            type="submit"
                            className="touch-target w-full bg-sage-600 hover:bg-sage-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs py-3"
                          >
                            🔓 Iniciar Turno y Abrir Caja
                          </button>
                        </form>
                      </div>
                    );
                  }
                })()}
              </div>

              {/* Columna Derecha: Feed de Auditoría & Historial de Arqueos */}
              <div className="space-y-6 lg:col-span-2">
                
                {/* 1. Feed de Auditoría Antifraude en Tiempo Real */}
                <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
                  <div className="flex justify-between items-center border-b border-card-border pb-3">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-widest text-ring">Feed de Auditoría Antifraude</h3>
                      <p className="text-[9px] text-foreground/50 mt-0.5 uppercase tracking-wider">Bitácora inmutable de anulaciones y movimientos críticos.</p>
                    </div>
                    <span className="bg-terracotta-500/10 text-terracotta-700 dark:text-terracotta-300 border border-terracotta-500/20 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg">
                      {auditLogs.length} Registros
                    </span>
                  </div>

                  <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                    {auditLogs.length === 0 ? (
                      <p className="text-xs text-foreground/40 italic text-center py-10 bg-background/30 rounded-2xl border border-card-border/40">
                        No hay registros de auditoría en la sesión actual.
                      </p>
                    ) : (
                      auditLogs.map((log) => {
                        const performer = users.find((u) => u.id === log.performed_by);
                        const authorizer = users.find((u) => u.id === log.authorized_by);
                        const isKDS = log.details?.kds_cancelled;
                        
                        return (
                          <div
                            key={log.id}
                            className="bg-background border border-card-border rounded-2xl p-4 flex flex-col justify-between gap-3 text-xs font-bold shadow-xs border-l-4 border-l-terracotta-500"
                          >
                            <div className="flex justify-between items-start gap-4">
                              <div>
                                <span className="text-foreground text-xs font-black flex items-center gap-1.5">
                                  ⚠️ Anulación de Platillo
                                  <span className="text-[8px] bg-terracotta-500/10 text-terracotta-750 dark:text-terracotta-300 border border-terracotta-500/20 px-1.5 py-0.2 rounded font-black tracking-wider uppercase scale-90">
                                    {isKDS ? "KDS Cocina" : "POS Caja"}
                                  </span>
                                </span>
                                <p className="text-[11px] text-foreground font-semibold mt-1">
                                  Plato: <span className="font-extrabold text-ring">{log.details?.item_name || "Desconocido"}</span> (Ticket: #{log.details?.order_id?.slice(-4).toUpperCase()})
                                </p>
                              </div>

                              <span className="text-[9px] font-mono text-foreground/40 shrink-0 font-medium">
                                {new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>

                            <div className="bg-card border border-card-border p-2.5 rounded-xl text-[10px] leading-normal font-bold">
                              <span className="text-terracotta-700 dark:text-terracotta-400 uppercase tracking-widest text-[8px] block mb-1">Motivo / Justificación:</span>
                              &quot;{log.details?.justification || "Sin motivo declarado"}&quot;
                            </div>

                            <div className="flex flex-wrap gap-x-4 gap-y-2 border-t border-card-border/50 pt-2 text-[9px] font-medium text-foreground/60">
                              <div>
                                <span className="text-foreground/40 uppercase tracking-wider font-extrabold">Solicitó:</span>{" "}
                                <span className="text-foreground font-bold">{performer?.name || "Desconocido"}</span>
                              </div>
                              <div>
                                <span className="text-foreground/40 uppercase tracking-wider font-extrabold">Autorizó PIN:</span>{" "}
                                <span className="text-foreground font-extrabold text-sage-650 dark:text-sage-400">{authorizer?.name || "Admin/Dueño"}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* 2. Historial de Arqueos y Cortes Z Anteriores */}
                <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-4 shadow-xs">
                  <div className="flex justify-between items-center border-b border-card-border pb-3">
                    <div>
                      <h3 className="text-xs font-black uppercase tracking-widest text-ring">Historial de Cortes Z de Caja</h3>
                      <p className="text-[9px] text-foreground/50 mt-0.5 uppercase tracking-wider">Historial relacional de saldos de cierre y discrepancias.</p>
                    </div>
                    <span className="bg-background text-foreground border border-card-border text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg">
                      {cashSessions.filter((s) => s.status === "closed").length} Sesiones
                    </span>
                  </div>

                  <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                    {cashSessions.filter((s) => s.status === "closed").length === 0 ? (
                      <p className="text-xs text-foreground/40 italic text-center py-10 bg-background/30 rounded-2xl border border-card-border/40">
                        No hay reportes de cortes Z cerrados anteriormente.
                      </p>
                    ) : (
                      cashSessions
                        .filter((s) => s.status === "closed")
                        .map((session) => {
                          const opener = users.find((u) => u.id === session.opened_by);
                          const closer = users.find((u) => u.id === session.closed_by);
                          const salesReport = session.z_report_data;
                          const hasDiscrepancy = (session.difference || 0) !== 0;

                          return (
                            <div
                              key={session.id}
                              className={`bg-background border rounded-2xl p-4 flex flex-col justify-between gap-3 text-xs font-bold shadow-xs ${
                                hasDiscrepancy 
                                  ? "border-l-4 border-l-crimson-500" 
                                  : "border-l-4 border-l-sage-500"
                              }`}
                            >
                              <div className="flex justify-between items-center">
                                <div>
                                  <span className="text-foreground text-xs font-black">Reporte Z #{session.id.toUpperCase().slice(-5)}</span>
                                  <span className="text-[8px] font-mono text-foreground/40 block mt-0.5">
                                    {new Date(session.opened_at).toLocaleDateString()} | {new Date(session.opened_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ➔ {session.closed_at ? new Date(session.closed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Cierre"}
                                  </span>
                                </div>
                                
                                <div className="text-right">
                                  <span className={`font-mono text-xs font-black ${
                                    (session.difference || 0) < 0 
                                      ? "text-crimson-600 dark:text-crimson-500" 
                                      : "text-sage-650 dark:text-sage-350"
                                  }`}>
                                    Diferencia: ${(session.difference || 0).toFixed(2)} MXN
                                  </span>
                                  <span className="text-[7px] text-foreground/45 block uppercase tracking-widest font-black mt-0.5">
                                    {(session.difference || 0) < 0 ? "Faltante en Arqueo" : (session.difference || 0) > 0 ? "Sobrante" : "Caja Cuadrada"}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2 bg-card border border-card-border p-2.5 rounded-xl text-[9px] font-medium text-foreground/60 text-center">
                                <div>
                                  <span className="block text-foreground/45 uppercase tracking-wider font-extrabold">Apertura</span>
                                  <span className="font-mono font-bold text-foreground text-[10px]">${session.opening_balance.toFixed(2)}</span>
                                </div>
                                <div>
                                  <span className="block text-foreground/45 uppercase tracking-wider font-extrabold">Esperado</span>
                                  <span className="font-mono font-bold text-foreground text-[10px]">${(session.expected_balance || 0).toFixed(2)}</span>
                                </div>
                                <div>
                                  <span className="block text-foreground/45 uppercase tracking-wider font-extrabold">Cierre Real</span>
                                  <span className="font-mono font-bold text-foreground text-[10px]">${(session.closing_balance || 0).toFixed(2)}</span>
                                </div>
                              </div>

                              {salesReport && (
                                <div className="bg-card border border-card-border/50 p-2.5 rounded-xl text-[9px] leading-normal font-bold">
                                  <span className="text-ring uppercase tracking-widest text-[8px] block mb-1">Resumen de Ventas por Categoría:</span>
                                  {Object.keys(salesReport.sales_by_category || {}).length === 0 ? (
                                    <span className="text-foreground/40 italic font-medium">Sin ventas procesadas en esta sesión.</span>
                                  ) : (
                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-medium">
                                      {Object.entries(salesReport.sales_by_category).map(([cat, amount]) => (
                                        <div key={cat} className="flex justify-between border-b border-card-border/30 last:border-b-0 py-0.5">
                                          <span className="text-foreground/60 truncate max-w-[120px]">{cat}:</span>
                                          <span className="font-mono text-foreground font-bold">${(amount as number).toFixed(2)}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}

                              <div className="flex justify-between items-center text-[8px] font-medium text-foreground/50 border-t border-card-border/50 pt-2 font-mono uppercase tracking-widest">
                                <span>Abrió: {opener?.name.split(" ")[0]}</span>
                                <span>Cerró: {closer?.name.split(" ")[0]}</span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM LOCAL RESET */}
        {activeTab === "system" && (
          <div className="space-y-6 animate-fade-in max-w-xl">
            <div className="border-b border-border pb-4">
              <h2 className="text-xl font-bold font-serif text-foreground uppercase tracking-widest">Mantenimiento de Datos</h2>
              <p className="text-xs text-foreground/50 mt-1">Restablece la simulación de base de datos a sus datos de demostración originales.</p>
            </div>
            
            <div className="bg-card border border-card-border p-6 rounded-[2rem] space-y-6 shadow-xs">
              <div className="flex items-start gap-4 text-crimson-700 dark:text-crimson-500 bg-crimson-100/60 dark:bg-crimson-950/10 border border-crimson-200 dark:border-crimson-900/20 p-4 rounded-2xl">
                <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-black uppercase tracking-wider">Zona de Peligro</h4>
                  <p className="text-[10px] text-foreground/60 mt-1 leading-normal font-semibold">
                    Borrará todas las comandas, mesas tomadas e ingresos acumulados en las pruebas, restaurando la cafetería piloto por defecto y sus PINs criptográficos.
                  </p>
                </div>
              </div>

              <button
                onClick={handleResetSystem}
                className="touch-target w-full bg-crimson-600 hover:bg-crimson-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 active:scale-95 transition-all uppercase tracking-widest shadow-xs"
              >
                <RotateCcw className="w-4 h-4" />
                Restablecer Base de Datos Local
              </button>
            </div>
          </div>
        )}

      </main>

      <style jsx global>{`
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
