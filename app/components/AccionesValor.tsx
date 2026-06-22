'use client';
import { useEffect, useState } from 'react';

interface VehiculoRow { nombre_completo: string; id_telemetria: string; anio: number; estado_cubiertas: number; estado_bateria: number; marca: string; modelo: string }
interface MascotaRow { id_telemetria: string; nombre_completo: string; tiene_mascota: number; tipo_mascota: string }
interface PuntajeRow { usuario: string; distancia_total: number }

interface Accion { icon: string; titulo: string; desc: string; usuario: string; accent: string; tag: string }

export default function AccionesValor() {
  const [acciones, setAcciones] = useState<Accion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/data/vehiculos.json').then(r => r.json()),
      fetch('/data/mascotas.json').then(r => r.json()),
      fetch('/data/puntajes.json').then(r => r.json()),
    ]).then(([vehData, mascData, puntData]) => {
      const vehiculos: VehiculoRow[] = vehData['Hoja1'] ?? [];
      const mascotas: MascotaRow[] = mascData['Hoja1'] ?? [];
      const puntajes: PuntajeRow[] = puntData['Hoja1'] ?? [];

      const distByUser = new Map<string, number>();
      puntajes.forEach(r => distByUser.set(r.usuario, (distByUser.get(r.usuario) ?? 0) + r.distancia_total));

      const medianDist = [...distByUser.values()].sort((a, b) => a - b)[Math.floor(distByUser.size / 2)] ?? 0;

      const actions: Accion[] = [];

      // 1. Auto viejo + alta exposición → cubiertas
      const currentYear = 2026;
      const viejoAlta = vehiculos.find(v =>
        (currentYear - v.anio) > 12 &&
        (distByUser.get(v.id_telemetria) ?? 0) > medianDist &&
        v.estado_cubiertas !== 1
      );
      if (viejoAlta) {
        actions.push({
          icon: '🛞',
          titulo: 'Revisión de cubiertas',
          desc: `${viejoAlta.marca} ${viejoAlta.modelo} ${viejoAlta.anio} · alta exposición y neumáticos con ${currentYear - viejoAlta.anio} años de rodado`,
          usuario: viejoAlta.nombre_completo,
          accent: '#f59e0b',
          tag: 'Prevención',
        });
      }

      // 2. Mascotas → Vetify
      const conMascota = mascotas.filter(m => m.tiene_mascota === 1).slice(0, 3);
      if (conMascota.length > 0) {
        actions.push({
          icon: '🐾',
          titulo: 'Oferta Vetify',
          desc: `${conMascota.length} usuarios con ${conMascota.map(m => m.tipo_mascota).join('/')} registrados — candidatos a seguro veterinario Vetify`,
          usuario: conMascota.map(m => m.nombre_completo.split(' ')[0]).join(', '),
          accent: '#f472b6',
          tag: 'Cross-sell',
        });
      }

      // 3. Batería baja → asistencia proactiva
      const bateriaBaja = vehiculos.filter(v => v.estado_bateria === 1).slice(0, 2);
      if (bateriaBaja.length > 0) {
        actions.push({
          icon: '🔋',
          titulo: 'Asistencia batería preventiva',
          desc: `${bateriaBaja.length} usuarios con batería en estado crítico — contacto proactivo reduce costo de asistencia en ruta`,
          usuario: bateriaBaja.map(v => v.nombre_completo.split(' ')[0]).join(', '),
          accent: '#00d4ff',
          tag: 'Retención',
        });
      }

      // Fallback if not enough data
      if (actions.length === 0) {
        actions.push({
          icon: '📊',
          titulo: 'Sin alertas activas',
          desc: 'No se detectaron oportunidades de acción con los datos actuales.',
          usuario: '',
          accent: '#ffffff40',
          tag: 'OK',
        });
      }

      setAcciones(actions);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">Acciones de valor</h3>
          <p className="text-xs text-white/40 mt-0.5">Oportunidades calculadas desde datos de cartera</p>
        </div>
        <span className="text-xs bg-[#10b981]/10 text-emerald-400 border border-[#10b981]/20 px-2 py-1 rounded-full">
          {loading ? '...' : `${acciones.length} activas`}
        </span>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-white/[0.03] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {acciones.map((a, i) => (
            <div
              key={i}
              className="rounded-xl p-4 border flex gap-3 items-start"
              style={{ borderColor: `${a.accent}20`, backgroundColor: `${a.accent}08` }}
            >
              <span className="text-2xl leading-none mt-0.5">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold" style={{ color: a.accent }}>{a.titulo}</span>
                  <span
                    className="text-xs px-2 py-0.5 rounded-full border flex-shrink-0"
                    style={{ color: a.accent, borderColor: `${a.accent}30`, backgroundColor: `${a.accent}10` }}
                  >
                    {a.tag}
                  </span>
                </div>
                <p className="text-xs text-white/50 leading-relaxed">{a.desc}</p>
                {a.usuario && (
                  <div className="mt-1.5 text-xs text-white/30">👤 {a.usuario}</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
