'use client';
import { useEffect, useState } from 'react';

export default function Topbar() {
  const [userCount, setUserCount] = useState<number | null>(null);

  useEffect(() => {
    fetch('/data/usuarios.json')
      .then(r => r.json())
      .then(d => setUserCount(d['Hoja1']?.length ?? 0))
      .catch(() => {});
  }, []);

  return (
    <header className="flex items-center justify-between px-8 py-4 border-b border-white/[0.08] bg-[#0a0a0f] sticky top-0 z-50">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <path d="M14 2L4 10v16h20V10L14 2z" fill="#00d4ff" fillOpacity="0.15" stroke="#00d4ff" strokeWidth="1.5"/>
            <path d="M10 26V18h8v8" stroke="#00d4ff" strokeWidth="1.5" strokeLinejoin="round"/>
            <circle cx="14" cy="13" r="2.5" fill="#00d4ff"/>
          </svg>
          <span className="text-2xl font-black tracking-widest text-[#00d4ff] font-mono">TRAIL</span>
        </div>
        <div className="h-5 w-px bg-white/20" />
        <span className="text-sm text-white/40 tracking-wide">cartera trail · Galicia Seguros</span>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 text-sm">
          <span className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
          <span className="text-white/50">En vivo</span>
        </div>
        <div className="text-sm text-white/60">
          {userCount !== null ? (
            <span>
              <span className="text-[#00d4ff] font-bold text-lg">{userCount}</span>
              <span className="ml-1 text-white/40">usuarios activos</span>
            </span>
          ) : (
            <span className="text-white/20 animate-pulse">cargando...</span>
          )}
        </div>
        <div className="text-xs text-white/25 font-mono">IKÉ Asistencia</div>
      </div>
    </header>
  );
}
