import { NextRequest, NextResponse } from 'next/server';
import { readFileSync } from 'fs';
import { join } from 'path';

function loadJson(file: string): unknown[] {
  try {
    const raw = readFileSync(join(process.cwd(), 'public', 'data', file), 'utf8');
    const parsed = JSON.parse(raw);
    const firstSheet = Object.values(parsed)[0];
    return Array.isArray(firstSheet) ? firstSheet : [];
  } catch {
    return [];
  }
}

function buildContext(): string {
  const usuarios = loadJson('usuarios.json') as { nombre_completo: string; email: string; sistema_operativo: string }[];
  const puntajes = loadJson('puntajes.json') as { usuario: string; nombre_completo: string; distancia_total: number; cantidad_viajes: number; atencion_promedio: number; suavidad_promedio: number; legal_promedio: number }[];
  const asistencias = loadJson('asistencia.json') as { id_telemetria: string; tipo: string; subtipo: string; costo: number; zona: string; resolucion: string }[];
  const vehiculos = loadJson('vehiculos.json') as { nombre_completo: string; marca: string; modelo: string; anio: number; estado_cubiertas: number; estado_bateria: number }[];

  // Aggregate puntajes per user
  const byUser = new Map<string, { distKm: number; viajes: number; score: number; nombre: string }>();
  puntajes.forEach(r => {
    const ex = byUser.get(r.usuario);
    const score = (r.atencion_promedio + r.suavidad_promedio + r.legal_promedio) / 3;
    if (ex) {
      ex.distKm += Math.round(r.distancia_total / 1000);
      ex.viajes += r.cantidad_viajes;
      ex.score = (ex.score + score) / 2;
    } else {
      byUser.set(r.usuario, { distKm: Math.round(r.distancia_total / 1000), viajes: r.cantidad_viajes, score, nombre: r.nombre_completo });
    }
  });

  const asistCount = new Map<string, number>();
  asistencias.forEach(a => asistCount.set(a.id_telemetria, (asistCount.get(a.id_telemetria) ?? 0) + 1));

  const lines: string[] = [
    `Cartera Trail – IKÉ Asistencia / Galicia Seguros`,
    `Total usuarios: ${usuarios.length}`,
    ``,
    `Usuarios y scores:`,
  ];

  Array.from(byUser.values()).forEach(u => {
    const asist = asistCount.get(u.nombre) ?? 0;
    lines.push(`- ${u.nombre}: ${u.distKm.toLocaleString()}km, ${u.viajes} viajes, score=${(u.score * 100).toFixed(1)}%${asist ? `, ${asist} asistencias` : ''}`);
  });

  lines.push(``, `Vehículos:`);
  vehiculos.forEach(v => {
    const currentYear = 2026;
    lines.push(`- ${v.nombre_completo}: ${v.marca} ${v.modelo} ${v.anio} (${currentYear - v.anio} años)${v.estado_cubiertas === 1 ? ', cubiertas desgastadas' : ''}${v.estado_bateria === 1 ? ', batería baja' : ''}`);
  });

  lines.push(``, `Asistencias recientes:`);
  asistencias.slice(0, 20).forEach(a => {
    lines.push(`- Tipo: ${a.tipo}/${a.subtipo}, zona: ${a.zona}, costo: $${a.costo?.toLocaleString()}, estado: ${a.resolucion}`);
  });

  return lines.join('\n');
}

export async function POST(req: NextRequest) {
  const key = process.env.GOOGLE_API_KEY;
  if (!key) {
    return NextResponse.json({ response: 'Falta GOOGLE_API_KEY en .env.local para activar KIKE.' }, { status: 200 });
  }

  let body: { message: string; history: { role: string; content: string }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const context = buildContext();
  const systemInstruction = `Eres KIKE, el asistente de análisis de la cartera Trail de IKÉ Asistencia / Galicia Seguros. Respondés en español, de forma concisa y con datos concretos. Tenés acceso a los siguientes datos en tiempo real de la cartera:\n\n${context}\n\nSiempre citás números específicos cuando estén disponibles. No inventés datos que no estén en el contexto.`;

  const contents = [
    ...body.history.map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: body.message }] },
  ];

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 512 },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text ?? 'Sin respuesta de Gemini.';
    return NextResponse.json({ response: text });
  } catch (e) {
    return NextResponse.json({ response: 'Error al llamar a Gemini. Verificá tu API key.' }, { status: 200 });
  }
}
