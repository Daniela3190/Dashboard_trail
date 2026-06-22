'use client';
import { useEffect, useState, useMemo } from 'react';

interface PuntajeRow {
  usuario: string;
  nombre_completo: string;
  distancia_total: number;
  cantidad_viajes: number;
  atencion_promedio: number;
  suavidad_promedio: number;
  legal_promedio: number;
}
interface AsistenciaRow { id_telemetria: string; zona: string; es_autopista: number }

interface UserRisk {
  nombre: string;
  kmTotal: number;
  score: number;
  asistencias: number;
  riskLabel: string;
  riskColor: string;
}

function getRiskLabel(score: number, km: number): { label: string; color: string } {
  if (score < 0.6 && km > 150) return { label: 'Alto', color: '#ef4444' };
  if (score < 0.7 && km > 80) return { label: 'Medio-alto', color: '#f97316' };
  if (score < 0.75) return { label: 'Medio', color: '#f59e0b' };
  return { label: 'Bajo', color: '#10b981' };
}

export default function ExposicionCard() {
  const [users, setUsers] = useState<UserRisk[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/data/puntajes.json').then(r => r.json()),
      fetch('/data/asistencia.json').then(r => r.json()),
    ]).then(([puntajesData, asistenciaData]) => {
      const rows: PuntajeRow[] = puntajesData['Hoja1'] ?? [];
      const asistRows: AsistenciaRow[] = asistenciaData['Hoja1'] ?? [];

      // Aggregate puntajes by user
      const byUser = new Map<string, PuntajeRow & { count: number }>();
      rows.forEach(r => {
        const existing = byUser.get(r.usuario);
        if (existing) {
          existing.distancia_total += r.distancia_total;
          existing.cantidad_viajes += r.cantidad_viajes;
          existing.atencion_promedio = (existing.atencion_promedio + r.atencion_promedio) / 2;
          existing.suavidad_promedio = (existing.suavidad_promedio + r.suavidad_promedio) / 2;
          existing.legal_promedio = (existing.legal_promedio + r.legal_promedio) / 2;
          existing.count++;
        } else {
          byUser.set(r.usuario, { ...r, count: 1 });
        }
      });

      // Count asistencias por user
      const asistByUser = new Map<string, number>();
      asistRows.forEach(a => {
        asistByUser.set(a.id_telemetria, (asistByUser.get(a.id_telemetria) ?? 0) + 1);
      });

      const result: UserRisk[] = Array.from(byUser.values()).map(u => {
        const kmTotal = Math.round(u.distancia_total / 1000);
        const score = (u.atencion_promedio + u.suavidad_promedio + u.legal_promedio) / 3;
        const asistencias = asistByUser.get(u.usuario) ?? 0;
        const { label, color } = getRiskLabel(score, kmTotal);
        return { nombre: u.nombre_completo, kmTotal, score, asistencias, riskLabel: label, riskColor: color };
      });

      result.sort((a, b) => {
        const riskOrder: Record<string, number> = { 'Alto': 0, 'Medio-alto': 1, 'Medio': 2, 'Bajo': 3 };
        return (riskOrder[a.riskLabel] ?? 3) - (riskOrder[b.riskLabel] ?? 3);
      });

      setUsers(result.slice(0, 8));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Exposición territorial</h3>
          <p className="text-xs text-white/40 mt-0.5">Usuarios por riesgo · distancia + score</p>
        </div>
        <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded-full">
          Riesgo operativo
        </span>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-10 rounded bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {users.map((u, i) => (
            <div key={i} className="flex items-center gap-3 py-1.5">
              <span className="text-xs text-white/20 w-4">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-white/80 truncate">{u.nombre}</div>
                <div className="text-xs text-white/40">
                  {u.kmTotal.toLocaleString()} km · score {(u.score * 100).toFixed(0)}%
                  {u.asistencias > 0 && ` · ${u.asistencias} asist.`}
                </div>
              </div>
              <span
                className="text-xs px-2 py-0.5 rounded-full border flex-shrink-0"
                style={{ color: u.riskColor, borderColor: `${u.riskColor}40`, backgroundColor: `${u.riskColor}10` }}
              >
                {u.riskLabel}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
