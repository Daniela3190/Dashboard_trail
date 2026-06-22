'use client';
import { useEffect, useState } from 'react';

interface VehiculoRow { id_telemetria: string; nombre_completo: string; anio: number; estado_cubiertas: number; estado_bateria: number }
interface AsistenciaRow { id_telemetria: string; tipo: string; costo: number }

interface UserPred {
  nombre: string;
  prob: number;
  razon: string;
  anio: number;
  asistencias: number;
}

function calcProb(anio: number, asistencias: number, estadoCubiertas: number, estadoBateria: number): number {
  const currentYear = 2026;
  const age = currentYear - anio;
  const ageFactor = Math.min(0.35, age / 20 * 0.35);
  const historyFactor = Math.min(0.35, asistencias * 0.12);
  const stateFactor = (estadoCubiertas === 1 || estadoBateria === 1) ? 0.15 : 0;
  return Math.min(0.95, 0.05 + ageFactor + historyFactor + stateFactor);
}

function getColor(prob: number): string {
  if (prob >= 0.6) return '#ef4444';
  if (prob >= 0.4) return '#f97316';
  if (prob >= 0.25) return '#f59e0b';
  return '#10b981';
}

export default function PrediccionAsistencia() {
  const [predictions, setPredictions] = useState<UserPred[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/data/vehiculos.json').then(r => r.json()),
      fetch('/data/asistencia.json').then(r => r.json()),
    ]).then(([vehData, asistData]) => {
      const vehiculos: VehiculoRow[] = vehData['Hoja1'] ?? [];
      const asistencias: AsistenciaRow[] = asistData['Hoja1'] ?? [];

      const asistCount = new Map<string, number>();
      asistencias.forEach(a => {
        asistCount.set(a.id_telemetria, (asistCount.get(a.id_telemetria) ?? 0) + 1);
      });

      const preds: UserPred[] = vehiculos.map(v => {
        const asist = asistCount.get(v.id_telemetria) ?? 0;
        const prob = calcProb(v.anio, asist, v.estado_cubiertas, v.estado_bateria);
        const currentYear = 2026;
        const reasons: string[] = [];
        if (currentYear - v.anio > 10) reasons.push(`auto ${v.anio}`);
        if (asist > 0) reasons.push(`${asist} asist. previas`);
        if (v.estado_cubiertas === 1) reasons.push('cubiertas desgastadas');
        if (v.estado_bateria === 1) reasons.push('batería baja');
        return {
          nombre: v.nombre_completo,
          prob,
          razon: reasons.join(' · ') || 'perfil base',
          anio: v.anio,
          asistencias: asist,
        };
      });

      preds.sort((a, b) => b.prob - a.prob);
      setPredictions(preds.slice(0, 8));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Predicción asistencia 30 días</h3>
          <p className="text-xs text-white/40 mt-0.5">Ranking por probabilidad · antigüedad + historial</p>
        </div>
        <span className="text-xs bg-[#7c3aed]/10 text-purple-400 border border-[#7c3aed]/20 px-2 py-1 rounded-full">
          Modelo v1
        </span>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-12 rounded bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {predictions.map((p, i) => {
            const color = getColor(p.prob);
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs text-white/20 w-4 flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-white/80 truncate">{p.nombre}</span>
                    <span className="text-sm font-bold ml-2 flex-shrink-0" style={{ color }}>
                      {Math.round(p.prob * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.06]">
                      <div
                        className="h-1.5 rounded-full transition-all"
                        style={{ width: `${p.prob * 100}%`, backgroundColor: color }}
                      />
                    </div>
                    <span className="text-xs text-white/30 flex-shrink-0 truncate max-w-[120px]">{p.razon}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
