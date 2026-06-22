'use client';
import { useEffect, useState } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Cell,
} from 'recharts';

interface PuntajeRow {
  usuario: string;
  nombre_completo: string;
  distancia_total: number;
  atencion_promedio: number;
  suavidad_promedio: number;
  legal_promedio: number;
}

interface Point {
  x: number;
  y: number;
  nombre: string;
  cuadrante: string;
}

const CUADRANTE_COLORS: Record<string, string> = {
  'Alto riesgo': '#ef4444',
  'Monitoreo': '#f59e0b',
  'Buen conductor': '#10b981',
  'Bajo uso': '#7c3aed',
};

const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-[#0d1117] border border-white/10 rounded-lg px-3 py-2 text-xs shadow-xl">
      <div className="font-medium text-white/90 mb-1">{d.nombre}</div>
      <div className="text-white/50">Exposición: {d.x.toLocaleString()} km</div>
      <div className="text-white/50">Score: {(d.y * 100).toFixed(1)}%</div>
      <div className="mt-1" style={{ color: CUADRANTE_COLORS[d.cuadrante] }}>{d.cuadrante}</div>
    </div>
  );
};

export default function MatrizRiesgo() {
  const [data, setData] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);
  const [midX, setMidX] = useState(100);

  useEffect(() => {
    fetch('/data/puntajes.json')
      .then(r => r.json())
      .then(d => {
        const rows: PuntajeRow[] = d['Hoja1'] ?? [];

        // Aggregate by user
        const byUser = new Map<string, { dist: number; scores: number[]; nombre: string }>();
        rows.forEach(r => {
          const existing = byUser.get(r.usuario);
          const score = (r.atencion_promedio + r.suavidad_promedio + r.legal_promedio) / 3;
          if (existing) {
            existing.dist += r.distancia_total;
            existing.scores.push(score);
          } else {
            byUser.set(r.usuario, { dist: r.distancia_total, scores: [score], nombre: r.nombre_completo });
          }
        });

        const points: Point[] = Array.from(byUser.values()).map(u => {
          const kmTotal = Math.round(u.dist / 1000);
          const avgScore = u.scores.reduce((s, v) => s + v, 0) / u.scores.length;
          return { x: kmTotal, y: avgScore, nombre: u.nombre, cuadrante: '' };
        });

        const allX = points.map(p => p.x);
        const medX = allX.sort((a, b) => a - b)[Math.floor(allX.length / 2)];
        const medY = 0.75;

        points.forEach(p => {
          if (p.x > medX && p.y < medY) p.cuadrante = 'Alto riesgo';
          else if (p.x > medX && p.y >= medY) p.cuadrante = 'Monitoreo';
          else if (p.x <= medX && p.y >= medY) p.cuadrante = 'Buen conductor';
          else p.cuadrante = 'Bajo uso';
        });

        setMidX(medX);
        setData(points);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const cuadranteCounts = data.reduce<Record<string, number>>((acc, p) => {
    acc[p.cuadrante] = (acc[p.cuadrante] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Matriz de riesgo</h3>
          <p className="text-xs text-white/40 mt-0.5">Exposición (km) × Score conductor · un punto por usuario</p>
        </div>
        <div className="flex flex-wrap gap-2 justify-end">
          {Object.entries(CUADRANTE_COLORS).map(([label, color]) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              <span className="text-xs text-white/40">{label} {cuadranteCounts[label] ? `(${cuadranteCounts[label]})` : ''}</span>
            </div>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 rounded bg-white/[0.03] animate-pulse" />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="x"
              type="number"
              name="Exposición"
              unit=" km"
              tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
              label={{ value: 'Exposición (km)', position: 'insideBottom', offset: -12, fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
            />
            <YAxis
              dataKey="y"
              type="number"
              name="Score"
              domain={[0.5, 1]}
              tickFormatter={v => `${Math.round(v * 100)}%`}
              tick={{ fill: 'rgba(255,255,255,0.3)', fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            />
            <ReferenceLine x={midX} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
            <ReferenceLine y={0.75} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 4" />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
            <Scatter data={data} name="Usuarios">
              {data.map((p, i) => (
                <Cell key={i} fill={CUADRANTE_COLORS[p.cuadrante]} fillOpacity={0.85} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
