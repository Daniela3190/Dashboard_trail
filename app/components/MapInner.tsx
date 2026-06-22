'use client';
import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, LayerGroup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

/* ─── Types ─────────────────────────────────────────────────── */
interface HogarRow { usuario: string; Latitud: number; Longitud: number; nombre_completo: string }
interface MascotaRow { id_telemetria: string; nombre_completo: string; tiene_mascota: number; tipo_mascota: string }
interface ProveedorRow { grua_id: number; nombre: string; lat: number; lng: number; zona: string; radio_cobertura_km: number; disponible: number }
interface SiniestroRow { latitud_siniestro: number; longitud_siniestro: number; gravedad_siniestro: string }
interface EventoRow { usuario: string; viaje: string; TipoEvento: string; Latitud: number; Longitud: number }
interface TransporteRow { viaje: string; modo_transporte: string }

/* ─── Autopistas CABA (hardcoded OK per spec) ───────────────── */
const AUTOPISTAS: { name: string; coords: [number, number][] }[] = [
  {
    name: '25 de Mayo / Perito Moreno',
    coords: [
      [-34.6482, -58.3800], [-34.6390, -58.4000], [-34.6320, -58.4250],
      [-34.6270, -58.4480], [-34.6240, -58.4700], [-34.6200, -58.4950],
      [-34.6170, -58.5120], [-34.6140, -58.5280],
    ],
  },
  {
    name: 'General Paz',
    coords: [
      [-34.5545, -58.5310], [-34.5660, -58.5230], [-34.5800, -58.5150],
      [-34.5960, -58.5100], [-34.6080, -58.5140], [-34.6200, -58.5190],
      [-34.6300, -58.5090], [-34.6410, -58.4900], [-34.6455, -58.4700],
      [-34.6455, -58.4500], [-34.6400, -58.4280], [-34.6290, -58.4100],
      [-34.6170, -58.3950], [-34.5990, -58.3820], [-34.5800, -58.3720],
      [-34.5660, -58.3640], [-34.5545, -58.3600],
    ],
  },
  {
    name: 'Lugones / Cantilo',
    coords: [
      [-34.5545, -58.5310], [-34.5530, -58.5100], [-34.5510, -58.4900],
      [-34.5490, -58.4700], [-34.5490, -58.4500], [-34.5500, -58.4280],
      [-34.5530, -58.4100], [-34.5560, -58.3900], [-34.5590, -58.3720],
    ],
  },
];

export interface LayerVisibility {
  autoRecorridos: boolean;
  motoRecorridos: boolean;
  accidentes: boolean;
  hogares: boolean;
  mascotas: boolean;
  telefono: boolean;
  frenadas: boolean;
  velocidad: boolean;
  autopistas: boolean;
  gruas: boolean;
}

interface Props { layers: LayerVisibility }

export default function MapInner({ layers }: Props) {
  const [hogares, setHogares] = useState<HogarRow[]>([]);
  const [mascotas, setMascotas] = useState<MascotaRow[]>([]);
  const [proveedores, setProveedores] = useState<ProveedorRow[]>([]);
  const [siniestros, setSiniestros] = useState<SiniestroRow[]>([]);
  const [eventos, setEventos] = useState<EventoRow[]>([]);
  const [transporte, setTransporte] = useState<TransporteRow[]>([]);

  useEffect(() => {
    fetch('/data/hogar.json').then(r => r.json()).then(d => setHogares((d['Hoja1'] ?? []).slice(0, 800))).catch(() => {});
    fetch('/data/mascotas.json').then(r => r.json()).then(d => setMascotas(d['Hoja1'] ?? [])).catch(() => {});
    fetch('/data/proveedores.json').then(r => r.json()).then(d => setProveedores(d['Hoja1'] ?? [])).catch(() => {});
    fetch('/data/siniestros_viales.json').then(r => r.json()).then(d => setSiniestros((d['HECHOS'] ?? []).slice(0, 1500))).catch(() => {});
    fetch('/data/eventos.json').then(r => r.json()).then(d => setEventos((d['Hoja1'] ?? []).slice(0, 2000))).catch(() => {});
    fetch('/data/transporte.json').then(r => r.json()).then(d => setTransporte(d['Hoja1'] ?? [])).catch(() => {});
  }, []);

  const viajeMode = useMemo(() => {
    const m = new Map<string, string>();
    transporte.forEach(t => m.set(t.viaje, t.modo_transporte));
    return m;
  }, [transporte]);

  const mascotaIds = useMemo(
    () => new Set(mascotas.filter(m => m.tiene_mascota === 1).map(m => m.id_telemetria)),
    [mascotas]
  );

  const mascotaHogares = useMemo(
    () => hogares.filter(h => mascotaIds.has(h.usuario)),
    [hogares, mascotaIds]
  );

  const autoEvents = useMemo(() => eventos.filter(e => viajeMode.get(e.viaje) === 'Auto'), [eventos, viajeMode]);
  const motoEvents = useMemo(() => eventos.filter(e => viajeMode.get(e.viaje) === 'Moto'), [eventos, viajeMode]);
  const velEvents = useMemo(() => eventos.filter(e => e.TipoEvento === 'exceso_de_velocidad'), [eventos]);
  const frenEvents = useMemo(() => eventos.filter(e => e.TipoEvento === 'curvas'), [eventos]);
  const accelEvents = useMemo(() => eventos.filter(e => e.TipoEvento === 'aceleracion'), [eventos]);

  return (
    <MapContainer
      center={[-34.615, -58.45]}
      zoom={12}
      style={{ height: '100%', width: '100%', background: '#0a0a0f' }}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
        maxZoom={19}
      />

      {/* Autopistas */}
      {layers.autopistas && AUTOPISTAS.map(a => (
        <Polyline key={a.name} positions={a.coords} pathOptions={{ color: '#fbbf24', weight: 2.5, opacity: 0.8 }}>
          <Tooltip sticky>{a.name}</Tooltip>
        </Polyline>
      ))}

      {/* Hogares */}
      {layers.hogares && (
        <LayerGroup>
          {hogares.map((h, i) => (
            <CircleMarker key={i} center={[h.Latitud, h.Longitud]} radius={4}
              pathOptions={{ color: '#10b981', fillColor: '#10b981', fillOpacity: 0.7, weight: 0.5 }}>
              <Tooltip>{h.nombre_completo}</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Mascotas */}
      {layers.mascotas && (
        <LayerGroup>
          {mascotaHogares.map((h, i) => (
            <CircleMarker key={i} center={[h.Latitud, h.Longitud]} radius={6}
              pathOptions={{ color: '#f472b6', fillColor: '#f472b6', fillOpacity: 0.8, weight: 1 }}>
              <Tooltip>🐾 {h.nombre_completo}</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Accidentes GCBA */}
      {layers.accidentes && (
        <LayerGroup>
          {siniestros.filter(s => s.latitud_siniestro && s.longitud_siniestro).map((s, i) => (
            <CircleMarker key={i} center={[s.latitud_siniestro, s.longitud_siniestro]} radius={3}
              pathOptions={{ color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.5, weight: 0.5 }}>
              <Tooltip>{s.gravedad_siniestro}</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Recorridos Auto */}
      {layers.autoRecorridos && (
        <LayerGroup>
          {autoEvents.filter(e => e.Latitud && e.Longitud).map((e, i) => (
            <CircleMarker key={i} center={[e.Latitud, e.Longitud]} radius={3}
              pathOptions={{ color: '#00d4ff', fillColor: '#00d4ff', fillOpacity: 0.4, weight: 0.5 }} />
          ))}
        </LayerGroup>
      )}

      {/* Recorridos Moto */}
      {layers.motoRecorridos && (
        <LayerGroup>
          {motoEvents.filter(e => e.Latitud && e.Longitud).map((e, i) => (
            <CircleMarker key={i} center={[e.Latitud, e.Longitud]} radius={3}
              pathOptions={{ color: '#ec4899', fillColor: '#ec4899', fillOpacity: 0.4, weight: 0.5 }} />
          ))}
        </LayerGroup>
      )}

      {/* Exceso velocidad */}
      {layers.velocidad && (
        <LayerGroup>
          {velEvents.filter(e => e.Latitud && e.Longitud).map((e, i) => (
            <CircleMarker key={i} center={[e.Latitud, e.Longitud]} radius={4}
              pathOptions={{ color: '#f97316', fillColor: '#f97316', fillOpacity: 0.7, weight: 0.5 }}>
              <Tooltip>Exceso velocidad</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Frenadas/Curvas bruscas */}
      {layers.frenadas && (
        <LayerGroup>
          {frenEvents.filter(e => e.Latitud && e.Longitud).map((e, i) => (
            <CircleMarker key={i} center={[e.Latitud, e.Longitud]} radius={4}
              pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.7, weight: 0.5 }}>
              <Tooltip>Curva / frenada brusca</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Aceleración brusca → "Uso teléfono" proxy */}
      {layers.telefono && (
        <LayerGroup>
          {accelEvents.filter(e => e.Latitud && e.Longitud).map((e, i) => (
            <CircleMarker key={i} center={[e.Latitud, e.Longitud]} radius={4}
              pathOptions={{ color: '#a855f7', fillColor: '#a855f7', fillOpacity: 0.7, weight: 0.5 }}>
              <Tooltip>Aceleración brusca</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}

      {/* Grúas */}
      {layers.gruas && (
        <LayerGroup>
          {proveedores.map(p => (
            <CircleMarker key={p.grua_id}
              center={[p.lat / 10000, p.lng / 10000]}
              radius={6}
              pathOptions={{ color: '#fbbf24', fillColor: p.disponible ? '#fbbf24' : '#6b7280', fillOpacity: 0.9, weight: 1.5 }}>
              <Tooltip>{p.nombre} · {p.zona} · {p.radio_cobertura_km}km cobertura{!p.disponible ? ' (no disponible)' : ''}</Tooltip>
            </CircleMarker>
          ))}
        </LayerGroup>
      )}
    </MapContainer>
  );
}
