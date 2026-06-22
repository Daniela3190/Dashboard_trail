'use client';
import { useEffect, useState } from 'react';

interface ProveedorRow { grua_id: number; nombre: string; lat: number; lng: number; zona: string; radio_cobertura_km: number; disponible: number }
interface HogarRow { usuario: string; Latitud: number; Longitud: number; nombre_completo: string }

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function CoberturaGruasCard() {
  const [stats, setStats] = useState<{
    total: number;
    disponibles: number;
    hogaresTotal: number;
    hogaresCubiertos: number;
    topZonas: { zona: string; gruas: number; disponibles: number }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/data/proveedores.json').then(r => r.json()),
      fetch('/data/hogar.json').then(r => r.json()),
    ]).then(([provData, hogarData]) => {
      const proveedores: ProveedorRow[] = provData['Hoja1'] ?? [];
      const hogares: HogarRow[] = (hogarData['Hoja1'] ?? []).slice(0, 500);

      const total = proveedores.length;
      const disponibles = proveedores.filter(p => p.disponible === 1).length;

      // Normalize lat/lng (stored as integers × 10000)
      const provNorm = proveedores.map(p => ({ ...p, latN: p.lat / 10000, lngN: p.lng / 10000 }));

      // Count hogares within coverage of any grúa
      let cubiertos = 0;
      hogares.forEach(h => {
        const covered = provNorm.some(p => haversineKm(h.Latitud, h.Longitud, p.latN, p.lngN) <= p.radio_cobertura_km);
        if (covered) cubiertos++;
      });

      // Group by zona
      const zonaMap = new Map<string, { gruas: number; disponibles: number }>();
      proveedores.forEach(p => {
        const existing = zonaMap.get(p.zona) ?? { gruas: 0, disponibles: 0 };
        zonaMap.set(p.zona, {
          gruas: existing.gruas + 1,
          disponibles: existing.disponibles + (p.disponible ? 1 : 0),
        });
      });
      const topZonas = Array.from(zonaMap.entries())
        .map(([zona, v]) => ({ zona, ...v }))
        .sort((a, b) => b.gruas - a.gruas)
        .slice(0, 5);

      setStats({ total, disponibles, hogaresTotal: hogares.length, hogaresCubiertos: cubiertos, topZonas });
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Cobertura grúas</h3>
          <p className="text-xs text-white/40 mt-0.5">Proveedores × hogares en radio</p>
        </div>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="#fbbf24">
          <path d="M10 18s-7-6.686-7-11A7 7 0 0117 7c0 4.314-7 11-7 11zm0-8.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z"/>
        </svg>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-8 rounded bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-white/[0.04] p-3 text-center">
              <div className="text-xl font-bold text-[#fbbf24]">{stats.total}</div>
              <div className="text-xs text-white/40">Total grúas</div>
            </div>
            <div className="rounded-lg bg-white/[0.04] p-3 text-center">
              <div className="text-xl font-bold text-[#10b981]">{stats.disponibles}</div>
              <div className="text-xs text-white/40">Disponibles</div>
            </div>
            <div className="rounded-lg bg-white/[0.04] p-3 text-center">
              <div className="text-xl font-bold text-[#00d4ff]">
                {Math.round((stats.hogaresCubiertos / stats.hogaresTotal) * 100)}%
              </div>
              <div className="text-xs text-white/40">Hogares cubiertos</div>
            </div>
          </div>

          {/* Coverage bar */}
          <div>
            <div className="flex justify-between text-xs text-white/40 mb-1">
              <span>Cobertura sobre muestra ({stats.hogaresTotal} hogares)</span>
              <span>{stats.hogaresCubiertos} cubiertos</span>
            </div>
            <div className="h-2 rounded-full bg-white/[0.06]">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-[#fbbf24] to-[#10b981]"
                style={{ width: `${(stats.hogaresCubiertos / stats.hogaresTotal) * 100}%` }}
              />
            </div>
          </div>

          {/* Top zonas */}
          <div>
            <div className="text-xs text-white/30 uppercase tracking-widest mb-2">Zonas</div>
            <div className="space-y-1.5">
              {stats.topZonas.map(z => (
                <div key={z.zona} className="flex items-center justify-between">
                  <span className="text-xs text-white/60">{z.zona}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#fbbf24]">{z.gruas} grúas</span>
                    <span className="text-xs text-white/30">·</span>
                    <span className="text-xs text-[#10b981]">{z.disponibles} disp.</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="text-sm text-white/30">Sin datos</div>
      )}
    </div>
  );
}
