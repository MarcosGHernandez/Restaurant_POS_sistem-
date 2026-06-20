"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/context/DatabaseContext";
import { Delete, Coffee, Sun, Moon } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login, currentUser, theme, toggleTheme } = useDatabase();
  const [pin, setPin] = useState<string>("");
  const [errorShake, setErrorShake] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");

  // Redirigir si ya hay un usuario logueado al cargar (Opción B)
  useEffect(() => {
    // Prefetch de rutas en segundo plano para velocidad de transición instantánea
    router.prefetch("/pos");
    router.prefetch("/kds");
    router.prefetch("/admin");

    if (currentUser) {
      redirectUser(currentUser.role);
    }
  }, [currentUser, router]);

  // Captura instantánea de teclado físico libre de condiciones de carrera (Race Conditions)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === "INPUT" || document.activeElement?.tagName === "TEXTAREA" || document.activeElement?.tagName === "SELECT") {
        return;
      }
      
      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        setPin((prev) => {
          if (prev.length < 5) {
            return prev + key;
          }
          return prev;
        });
        setErrorMessage("");
      } else if (key === "Backspace") {
        e.preventDefault();
        setPin((prev) => prev.slice(0, -1));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Hook reactivo de validación automática cuando el PIN alcanza los 5 dígitos
  useEffect(() => {
    if (pin.length === 5) {
      validatePin(pin);
    }
  }, [pin]);

  const redirectUser = (role: string) => {
    if (role === "waiter" || role === "cashier") {
      router.push("/pos");
    } else if (role === "kitchen") {
      router.push("/kds");
    } else {
      router.push("/admin");
    }
  };

  const handleKeyPress = (num: string) => {
    setPin((prev) => {
      if (prev.length < 5) {
        return prev + num;
      }
      return prev;
    });
    setErrorMessage("");
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const validatePin = async (enteredPin: string) => {
    const loggedUser = await login(enteredPin);
    if (loggedUser) {
      // Disparar vibración de retroalimentación en dispositivos móviles
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([50]);
      }
      // Redirección instantánea sin esperar a que el estado se propague a través de re-renders
      redirectUser(loggedUser.role);
    } else {
      // Si falla, limpiar, agitar y mostrar error
      setErrorShake(true);
      setPin("");
      setErrorMessage("PIN incorrecto. Reintente.");
      
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
        window.navigator.vibrate([100, 50, 100]);
      }
      
      setTimeout(() => {
        setErrorShake(false);
      }, 500);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col items-center justify-between p-6 sm:p-8 relative overflow-hidden select-none transition-colors duration-150">
      
      {/* Botón flotante para cambiar el tema */}
      <div className="absolute top-6 right-6 z-20">
        <button
          onClick={toggleTheme}
          className="touch-target p-3 rounded-full border border-border bg-card hover:bg-background/80 text-foreground active:scale-95 transition-all outline-none flex items-center justify-center shadow-xs"
          title="Cambiar tema"
        >
          {theme === "dark" ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-blue-600" />
          )}
        </button>
      </div>

      {/* Elementos de fondo orgánicos, mates y súper sutiles */}
      <div className="absolute top-[-30%] left-[-20%] w-[80%] h-[60%] bg-ring/5 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[80%] h-[60%] bg-ring/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Header Clásico */}
      <div className="flex flex-col items-center text-center mt-6 sm:mt-12 z-10">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-card border border-border rounded-2xl flex items-center justify-center mb-3 sm:mb-4 shadow-xs">
          <Coffee className="w-5 h-5 sm:w-6 sm:h-6 text-ring" />
        </div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-[0.25em] font-serif">EL CAFECITO</h1>
        <p className="text-[9px] sm:text-[10px] text-foreground/50 mt-1 sm:mt-1.5 uppercase tracking-[0.35em] font-black border-t border-border pt-1.5 px-3">
          Sistema Operativo POS
        </p>
      </div>

      {/* Visor de PIN y Teclado Táctil */}
      <div className="flex flex-col items-center justify-center w-full max-w-xs z-10 my-auto">
        
        {/* Puntos Indicadores Clásicos */}
        <div className="flex flex-col items-center mb-6 sm:mb-10">
          <div 
            className="flex gap-6 items-center"
            style={errorShake ? { animation: "shake 0.3s ease-in-out" } : undefined}
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <div
                key={index}
                className={`w-3.5 h-3.5 rounded-full border transition-all duration-150 ${
                  index < pin.length
                    ? "bg-ring border-ring scale-110 shadow-xs"
                    : "bg-transparent border-border"
                }`}
              />
            ))}
          </div>
          <p className="text-[8px] text-foreground/40 uppercase tracking-[0.18em] font-extrabold mt-3 animate-pulse">
            Escribe con el teclado o usa los botones
          </p>
        </div>

        {/* Mensaje de Error Mate */}
        <div className="h-6 mb-4">
          {errorMessage && (
            <p className="text-xs text-crimson-600 dark:text-crimson-500 font-bold uppercase tracking-widest">
              {errorMessage}
            </p>
          )}
        </div>

        {/* Cuadrícula Numérica Mate y Clásica */}
        <div className="grid grid-cols-3 gap-5 w-full">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
            <button
              key={num}
              onClick={() => handleKeyPress(num)}
              className="touch-target aspect-square rounded-full border border-border bg-card text-xl font-bold text-foreground flex items-center justify-center hover:bg-background/80 active:bg-border/30 active:scale-95 transition-all outline-none shadow-xs"
            >
              {num}
            </button>
          ))}
          
          {/* Botón Vacío / Indicador */}
          <div className="aspect-square flex items-center justify-center text-[10px] text-foreground/40 font-bold uppercase tracking-wider">
            Ingreso
          </div>

          <button
            onClick={() => handleKeyPress("0")}
            className="touch-target aspect-square rounded-full border border-border bg-card text-xl font-bold text-foreground flex items-center justify-center hover:bg-background/80 active:bg-border/30 active:scale-95 transition-all outline-none shadow-xs"
          >
            0
          </button>

          <button
            onClick={handleDelete}
            className="touch-target aspect-square rounded-full border border-transparent bg-transparent text-foreground/40 flex items-center justify-center hover:text-foreground active:scale-90 transition-all outline-none"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Helper Clásico */}
      <div className="w-full max-w-sm bg-card border border-border rounded-3xl p-4 text-center z-10 shadow-xs">
        <p className="text-[10px] text-foreground/60 font-extrabold uppercase tracking-widest mb-2.5">Accesos Rápidos de Prueba</p>
        <div className="grid grid-cols-5 gap-1.5 text-xs">
          <div className="bg-background p-1.5 rounded-xl border border-border shadow-xs">
            <p className="text-foreground font-black">11111</p>
            <p className="text-[8px] text-foreground/50 uppercase tracking-widest font-bold mt-0.5">Mesero</p>
          </div>
          <div className="bg-background p-1.5 rounded-xl border border-border shadow-xs">
            <p className="text-foreground font-black">22222</p>
            <p className="text-[8px] text-foreground/50 uppercase tracking-widest font-bold mt-0.5">Cocina</p>
          </div>
          <div className="bg-background p-1.5 rounded-xl border border-border shadow-xs">
            <p className="text-foreground font-black">33333</p>
            <p className="text-[8px] text-foreground/50 uppercase tracking-widest font-bold mt-0.5">Admin</p>
          </div>
          <div className="bg-background p-1.5 rounded-xl border border-border shadow-xs">
            <p className="text-foreground font-black">44444</p>
            <p className="text-[8px] text-foreground/50 uppercase tracking-widest font-bold mt-0.5">Owner</p>
          </div>
          <div className="bg-background p-1.5 rounded-xl border border-border shadow-xs">
            <p className="text-foreground font-black">55555</p>
            <p className="text-[8px] text-foreground/50 uppercase tracking-widest font-bold mt-0.5">Cajero</p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-8px); }
          40%, 80% { transform: translateX(8px); }
        }
      `}</style>
    </main>
  );
}
