'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { LayerVisibility } from './MapInner';

const MapInner = dynamic(() => import('./MapInner'), { ssr: false, loading: () => (
  <div className="flex items-center justify-center h-full bg-[#0d1117] text-white/30 text-sm">
    Cargando mapa...
  </div>
) });

const LAYERS: { key: keyof LayerVisibility; label: string; color: string }[] = [
  { key: 'autoRecorridos',  label: 'Recorridos auto',      color: '#00d4ff' },
  { key: 'motoRecorridos',  label: 'Recorridos moto',      color: '#ec4899' },
  { key: 'accidentes',      label: 'Accidentes GCBA',      color: '#ef4444' },
  { key: 'hogares',         label: 'Hogares',              color: '#10b981' },
  { key: 'mascotas',        label: 'Mascotas',             color: '#f472b6' },
  { key: 'telefono',        label: 'Aceleración brusca',   color: '#a855f7' },
  { key: 'frenadas',        label: 'Frenadas/Curvas',      color: '#f59e0b' },
  { key: 'velocidad',       label: 'Exceso velocidad',     color: '#f97316' },
  { key: 'autopistas',      label: 'Autopistas + Gral Paz',color: '#fbbf24' },
  { key: 'gruas',           label: 'Grúas',                color: '#fbbf24' },
];

export default function TrailMap() {
  const [layers, setLayers] = useState<LayerVisibility>({
    autoRecorridos: true,
    motoRecorridos: false,
    accidentes: true,
    hogares: true,
    mascotas: false,
    telefono: false,
    frenadas: false,
    velocidad: true,
    autopistas: true,
    gruas: true,
  });

  const toggle = (key: keyof LayerVisibility) =>
    setLayers(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="mx-8 mb-5 rounded-xl border border-white/[0.08] overflow-hidden" style={{ height: 450 }}>
      <div className="relative h-full">
        <MapInner layers={layers} />

        {/* Layer panel */}
        <div className="absolute top-3 right-3 z-[1000] bg-[rgba(10,10,15,0.92)] border border-white/[0.1] rounded-xl p-3 backdrop-blur-sm min-w-[180px]">
          <div className="text-[10px] text-white/40 uppercase tracking-widest mb-2 font-mono">Capas</div>
          {LAYERS.map(l => (
            <button
              key={l.key}
              onClick={() => toggle(l.key)}
              className="flex items-center gap-2 w-full py-1 px-1 rounded hover:bg-white/[0.05] transition-colors"
            >
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0 border"
                style={{
                  backgroundColor: layers[l.key] ? l.color : 'transparent',
                  borderColor: l.color,
                }}
              />
              <span className={`text-xs ${layers[l.key] ? 'text-white/80' : 'text-white/30'}`}>
                {l.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
