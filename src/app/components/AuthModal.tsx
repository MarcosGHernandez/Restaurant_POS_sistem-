"use client";

import React, { useState, useEffect } from "react";
import { useDatabase } from "@/context/DatabaseContext";
import { Key, Delete, X, MessageSquare } from "lucide-react";

// Función SHA-256 criptográfica pura para validaciones del lado del cliente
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

interface AuthModalProps {
  title: string;
  description: string;
  onConfirm: (authorizedUser: any, justification: string) => void;
  onCancel: () => void;
  requireJustification?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  title,
  description,
  onConfirm,
  onCancel,
  requireJustification = true
}) => {
  const { users } = useDatabase();
  const [pin, setPin] = useState<string>("");
  const [justification, setJustification] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [shake, setShake] = useState<boolean>(false);
  const [step, setStep] = useState<"justification" | "pin">(requireJustification ? "justification" : "pin");

  // Capturar teclado físico para el PIN Pad
  useEffect(() => {
    if (step !== "pin") return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        setPin((prev) => (prev.length < 5 ? prev + key : prev));
        setErrorMessage("");
      } else if (key === "Backspace") {
        e.preventDefault();
        setPin((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [step]);

  // Ejecutar validación del PIN al completar los 5 dígitos
  useEffect(() => {
    if (pin.length === 5) {
      handleValidate();
    }
  }, [pin]);

  const handleKeyPress = (num: string) => {
    setPin((prev) => (prev.length < 5 ? prev + num : prev));
    setErrorMessage("");
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (requireJustification && !justification.trim()) {
      setErrorMessage("La justificación es requerida.");
      return;
    }
    setErrorMessage("");
    setStep("pin");
  };

  const handleValidate = () => {
    const hashed = sha256(pin);
    const authUser = users.find(
      (u) => u.pin_hash === hashed && (u.role === "admin" || u.role === "owner")
    );

    if (authUser) {
      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([50]);
      }
      onConfirm(authUser, justification);
    } else {
      setShake(true);
      setPin("");
      setErrorMessage("Autorización fallida. Solo perfiles Admin/Owner.");
      if (typeof window !== "undefined" && window.navigator?.vibrate) {
        window.navigator.vibrate([100, 50, 100]);
      }
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 dark:bg-black/85 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border border-card-border rounded-[2.5rem] p-6 shadow-2xl animate-fade-in relative overflow-hidden flex flex-col justify-between">
        
        {/* Encabezado */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-background border border-border rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs">
            <Key className="w-5 h-5 text-ring" />
          </div>
          <h3 className="text-sm font-black uppercase tracking-widest text-foreground font-serif">{title}</h3>
          <p className="text-[10px] text-foreground/50 mt-1 max-w-[240px] mx-auto leading-normal">{description}</p>
        </div>

        {/* STEP 1: JUSTIFICACIÓN */}
        {step === "justification" && (
          <form onSubmit={handleNextStep} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-foreground/45 flex items-center gap-1.5 justify-center">
                <MessageSquare className="w-3 h-3" />
                Motivo / Justificación
              </label>
              <textarea
                required
                value={justification}
                onChange={(e) => {
                  setJustification(e.target.value);
                  setErrorMessage("");
                }}
                placeholder="Ej. Cliente solicitó cambio / Ingrediente agotado en bodega..."
                className="w-full bg-background border border-border rounded-2xl p-4 text-xs text-foreground placeholder-foreground/30 focus:outline-none focus:border-ring transition-all resize-none h-24"
                autoFocus
              />
            </div>

            {errorMessage && (
              <p className="text-[10px] text-center text-crimson-600 dark:text-crimson-500 font-bold uppercase tracking-wider">{errorMessage}</p>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="touch-target flex-1 bg-background hover:bg-card border border-card-border text-foreground font-bold rounded-2xl text-xs transition-all active:scale-95 py-2.5 uppercase tracking-wider"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="touch-target flex-1 bg-sage-600 hover:bg-sage-700 text-white font-bold rounded-2xl text-xs shadow-xs transition-all active:scale-95 py-2.5 uppercase tracking-wider"
              >
                Continuar
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: PIN DE ADMINISTRACIÓN */}
        {step === "pin" && (
          <div className="space-y-6">
            
            {/* Puntos Indicadores */}
            <div className="flex flex-col items-center">
              <div 
                className="flex gap-5 items-center h-4"
                style={shake ? { animation: "shake 0.3s ease-in-out" } : undefined}
              >
                {[0, 1, 2, 3, 4].map((index) => (
                  <div
                    key={index}
                    className={`w-3 h-3 rounded-full border transition-all duration-150 ${
                      index < pin.length
                        ? "bg-ring border-ring scale-110 shadow-xs"
                        : "bg-transparent border-border"
                    }`}
                  />
                ))}
              </div>
              <p className="text-[8px] text-foreground/40 uppercase tracking-widest font-extrabold mt-2.5">
                Ingresa PIN de Autorización (5 Dígitos)
              </p>
            </div>

            {/* Mensaje de Error */}
            <div className="h-4 text-center">
              {errorMessage && (
                <p className="text-[9px] text-crimson-600 dark:text-crimson-500 font-bold uppercase tracking-widest">
                  {errorMessage}
                </p>
              )}
            </div>

            {/* Grid Numérico */}
            <div className="grid grid-cols-3 gap-3.5 max-w-[240px] mx-auto">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                <button
                  key={num}
                  onClick={() => handleKeyPress(num)}
                  className="touch-target aspect-square rounded-full border border-border bg-card text-md font-bold text-foreground flex items-center justify-center hover:bg-background/80 active:bg-border/30 active:scale-95 transition-all outline-none shadow-xs"
                >
                  {num}
                </button>
              ))}
              
              <button
                onClick={onCancel}
                className="touch-target aspect-square rounded-full bg-transparent text-foreground/45 flex items-center justify-center hover:text-foreground active:scale-90 transition-all outline-none"
              >
                <X className="w-4 h-4" />
              </button>

              <button
                onClick={() => handleKeyPress("0")}
                className="touch-target aspect-square rounded-full border border-border bg-card text-md font-bold text-foreground flex items-center justify-center hover:bg-background/80 active:bg-border/30 active:scale-95 transition-all outline-none shadow-xs"
              >
                0
              </button>

              <button
                onClick={handleDelete}
                className="touch-target aspect-square rounded-full bg-transparent text-foreground/45 flex items-center justify-center hover:text-foreground active:scale-90 transition-all outline-none"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
};
