import Topbar from './components/Topbar';
import KpiStrip from './components/KpiStrip';
import TrailMap from './components/TrailMap';
import ExposicionCard from './components/ExposicionCard';
import CoberturaGruasCard from './components/CoberturaGruasCard';
import MatrizRiesgo from './components/MatrizRiesgo';
import PrediccionAsistencia from './components/PrediccionAsistencia';
import KikeChat from './components/KikeChat';
import AccionesValor from './components/AccionesValor';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* 1. TOPBAR */}
      <Topbar />

      {/* 2. KPI STRIP */}
      <KpiStrip />

      {/* 3. MAPA */}
      <TrailMap />

      {/* 4. ROW 1 — Exposición + Cobertura grúas */}
      <div className="grid grid-cols-2 gap-4 px-8 mb-5">
        <ExposicionCard />
        <CoberturaGruasCard />
      </div>

      {/* 5. ROW 2 — Matriz riesgo + Predicción */}
      <div className="grid grid-cols-2 gap-4 px-8 mb-5">
        <MatrizRiesgo />
        <PrediccionAsistencia />
      </div>

      {/* 6. BANNER CAPA 2 */}
      <div className="mx-8 mb-5 rounded-xl border border-[#7c3aed]/30 bg-gradient-to-r from-[#7c3aed]/10 to-[#00d4ff]/5 px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-[#7c3aed]/20 border border-[#7c3aed]/40 flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="#a78bfa">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd"/>
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold text-white/90">
              Al integrar datos de Galicia Seguros — <span className="text-[#a78bfa]">próxima fase</span>
            </div>
            <div className="text-xs text-white/40 mt-0.5">
              Historial de siniestros declarados · cobertura contratada · renovaciones próximas · datos SSN
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#7c3aed] border border-[#7c3aed]/30 rounded-full px-3 py-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><circle cx="6" cy="6" r="4"/></svg>
          Capa 2 · En desarrollo
        </div>
      </div>

      {/* 7. ROW CAPA 2 */}
      <div className="grid grid-cols-2 gap-4 px-8 mb-8">
        {/* Predicción siniestros — locked */}
        <div className="rounded-xl p-5 border border-[#7c3aed]/20 bg-[rgba(124,58,237,0.04)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white/50">Predicción de siniestros</h3>
            <div className="flex items-center gap-1.5 text-xs text-[#7c3aed]/70 border border-[#7c3aed]/20 px-2 py-1 rounded-full">
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
                <path fillRule="evenodd" d="M3 4V3a2 2 0 114 0v1h1a1 1 0 011 1v3a1 1 0 01-1 1H2a1 1 0 01-1-1V5a1 1 0 011-1h1zm2-1a1 1 0 10-2 0v1h2V3z" clipRule="evenodd"/>
              </svg>
              Requiere Capa 2
            </div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-8 text-center gap-3">
            <div className="w-12 h-12 rounded-full bg-[#7c3aed]/10 border border-[#7c3aed]/20 flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <p className="text-sm text-white/30 max-w-xs">
              Requiere historial de siniestros declarados de Galicia Seguros para entrenar el modelo predictivo.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {['Datos SSN', 'Historial pólizas', 'Datos GCBA'].map(tag => (
                <span key={tag} className="text-xs text-white/20 border border-white/[0.06] px-2 py-0.5 rounded-full">{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Acciones de valor */}
        <AccionesValor />
      </div>

      {/* 8. KIKE — floating chat */}
      <KikeChat />
    </div>
  );
}
