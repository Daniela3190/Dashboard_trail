'use client';
import { useEffect, useState } from 'react';

type Franja = { dia: number; noche: number; madrugada: number };
type Modos = { auto: number; moto: number; total: number };

function getHour(comienzo: string): number {
  const parts = comienzo.split(' ');
  if (parts.length < 2) return 0;
  return parseInt(parts[1].split(':')[0], 10);
}

function getFranja(h: number): keyof Franja {
  if (h >= 6 && h < 20) return 'dia';
  if (h >= 20 || h < 2) return 'noche';
  return 'madrugada';
}

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent: string;
  icon: React.ReactNode;
  loading?: boolean;
}

function KpiCard({ label, value, sub, accent, icon, loading }: KpiCardProps) {
  return (
    <div className="flex-1 rounded-xl p-5 border border-white/[0.08] bg-[rgba(255,255,255,0.03)] flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/40 uppercase tracking-widest">{label}</span>
        <span style={{ color: accent }}>{icon}</span>
      </div>
      {loading ? (
        <div className="h-8 w-24 rounded bg-white/[0.05] animate-pulse" />
      ) : (
        <div>
          <div className="text-2xl font-bold" style={{ color: accent }}>{value}</div>
          {sub && <div className="text-xs text-white/40 mt-1">{sub}</div>}
        </div>
      )}
    </div>
  );
}

export default function KpiStrip() {
  const [usuariosCount, setUsuariosCount] = useState<number | null>(null);
  const [franja, setFranja] = useState<Franja | null>(null);
  const [modos, setModos] = useState<Modos | null>(null);
  const [autopista, setAutopista] = useState<number | null>(null);

  useEffect(() => {
    fetch('/data/usuarios.json')
      .then(r => r.json())
      .then(d => setUsuariosCount(d['Hoja1']?.length ?? 0))
      .catch(() => {});

    fetch('/data/transporte.json')
      .then(r => r.json())
      .then(d => {
        const rows = d['Hoja1'] ?? [];
        const f: Franja = { dia: 0, noche: 0, madrugada: 0 };
        const m: Modos = { auto: 0, moto: 0, total: rows.length };
        rows.forEach((r: { comienzo: string; modo_transporte: string }) => {
          if (r.comienzo) {
            const h = getHour(r.comienzo);
            f[getFranja(h)]++;
          }
          if (r.modo_transporte === 'Auto') m.auto++;
          if (r.modo_transporte === 'Moto') m.moto++;
        });
        setFranja(f);
        setModos(m);
      })
      .catch(() => {});

    fetch('/data/asistencia.json')
      .then(r => r.json())
      .then(d => {
        const rows = d['Hoja1'] ?? [];
        const total = rows.length;
        const enAuto = rows.filter((r: { es_autopista: number }) => r.es_autopista === 1).length;
        setAutopista(total > 0 ? Math.round((enAuto / total) * 100) : 0);
      })
      .catch(() => {});
  }, []);

  const dominantFranja = franja
    ? (Object.entries(franja).sort((a, b) => b[1] - a[1])[0] as [string, number])
    : null;

  const franjaLabels: Record<string, string> = { dia: 'Día', noche: 'Noche', madrugada: 'Madrugada' };
  const franjaColors: Record<string, string> = { dia: '#f59e0b', noche: '#7c3aed', madrugada: '#00d4ff' };

  const autoPorc = modos && modos.total > 0 ? Math.round((modos.auto / modos.total) * 100) : null;
  const motoPorc = modos && modos.total > 0 ? Math.round((modos.moto / modos.total) * 100) : null;

  return (
    <div className="flex gap-4 px-8 py-5">
      <KpiCard
        label="Usuarios activos"
        value={usuariosCount ?? '—'}
        sub="cartera trail total"
        accent="#00d4ff"
        icon={
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"/>
          </svg>
        }
        loading={usuariosCount === null}
      />

      <KpiCard
        label="Franja horaria dominante"
        value={dominantFranja ? franjaLabels[dominantFranja[0]] : '—'}
        sub={
          franja
            ? `Día ${Math.round((franja.dia / (franja.dia + franja.noche + franja.madrugada)) * 100)}% · Noche ${Math.round((franja.noche / (franja.dia + franja.noche + franja.madrugada)) * 100)}% · Madrugada ${Math.round((franja.madrugada / (franja.dia + franja.noche + franja.madrugada)) * 100)}%`
            : undefined
        }
        accent={dominantFranja ? franjaColors[dominantFranja[0]] : '#f59e0b'}
        icon={
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
          </svg>
        }
        loading={franja === null}
      />

      <KpiCard
        label="Modo transporte"
        value={
          autoPorc !== null ? (
            <span className="flex items-baseline gap-2">
              <span>{autoPorc}% auto</span>
              <span className="text-sm font-normal text-pink-400">{motoPorc}% moto</span>
            </span>
          ) : '—'
        }
        sub={modos ? `${modos.auto.toLocaleString()} viajes auto · ${modos.moto.toLocaleString()} en moto` : undefined}
        accent="#10b981"
        icon={
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"/>
            <path d="M3 4h1l1.5 6h9l1.5-6H17M5.5 10H14.5"/>
          </svg>
        }
        loading={modos === null}
      />

      <KpiCard
        label="Viajes en autopista"
        value={autopista !== null ? `${autopista}%` : '—'}
        sub="de asistencias ocurridas en autopista"
        accent="#f59e0b"
        icon={
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd"/>
          </svg>
        }
        loading={autopista === null}
      />
    </div>
  );
}
