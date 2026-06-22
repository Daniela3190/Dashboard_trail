'use client';
import { useState, useRef, useEffect } from 'react';

interface Message { role: 'user' | 'assistant'; content: string }

const SUGGESTED = [
  '¿Cuántos usuarios tienen alto riesgo de asistencia este mes?',
  '¿Qué usuarios tienen vehículos con mayor antigüedad?',
  '¿Cuál es el promedio de score de conducción de la cartera?',
];

function KikeIcon({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {/* Pin body */}
      <path d="M24 4C16.268 4 10 10.268 10 18c0 10 14 26 14 26s14-16 14-26C38 10.268 31.732 4 24 4z"
        fill="#185FA5" fillOpacity="0.9" />
      <path d="M24 4C16.268 4 10 10.268 10 18c0 10 14 26 14 26s14-16 14-26C38 10.268 31.732 4 24 4z"
        stroke="#00d4ff" strokeWidth="1.5" />
      {/* Face */}
      <circle cx="24" cy="17" r="9" fill="#0d1a2e" />
      {/* Eyes */}
      <circle cx="21" cy="16" r="1.5" fill="#185FA5" />
      <circle cx="27" cy="16" r="1.5" fill="#185FA5" />
      <circle cx="21.5" cy="15.5" r="0.5" fill="#7cc8ff" />
      <circle cx="27.5" cy="15.5" r="0.5" fill="#7cc8ff" />
      {/* Smile */}
      <path d="M20 19.5 Q24 22.5 28 19.5" stroke="#185FA5" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
    </svg>
  );
}

function AssistantAvatar() {
  return (
    <div className="w-8 h-8 rounded-full bg-[#0d1a2e] border border-[#00d4ff]/30 flex items-center justify-center flex-shrink-0">
      <KikeIcon size={24} />
    </div>
  );
}

export default function KikeChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  async function send(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/kike', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.response ?? 'Sin respuesta.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error al conectar. Verificá la API key de Gemini en .env.local.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className="fixed bottom-6 right-6 z-[2000] group transition-transform hover:scale-110 active:scale-95"
        aria-label="Abrir KIKE"
      >
        <div className="relative">
          <KikeIcon size={56} />
          <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#10b981] border-2 border-[#0a0a0f] animate-pulse" />
        </div>
        <div className="absolute -top-8 right-0 bg-[#0d1117] border border-white/10 rounded-lg px-2 py-1 text-xs text-white/60 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
          KIKE · Asistente
        </div>
      </button>

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-24 right-6 z-[1999] w-[380px] max-h-[560px] flex flex-col rounded-2xl border border-white/[0.1] bg-[#0d1117] shadow-2xl shadow-black/60 overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-white/[0.08] bg-[rgba(0,212,255,0.04)]">
            <KikeIcon size={36} />
            <div>
              <div className="text-sm font-bold text-[#00d4ff]">KIKE</div>
              <div className="text-xs text-white/40">Asistente de cartera · Galicia Seguros</div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="ml-auto text-white/30 hover:text-white/70 transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0" style={{ maxHeight: 360 }}>
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-white/50 text-center">
                  Hola, soy KIKE. Te ayudo a entender tu cartera Trail.
                </p>
                <div className="space-y-2">
                  {SUGGESTED.map((q, i) => (
                    <button
                      key={i}
                      onClick={() => send(q)}
                      className="w-full text-left text-xs text-white/60 border border-white/[0.08] rounded-xl px-3 py-2.5 bg-white/[0.03] hover:bg-white/[0.06] hover:text-white/80 transition-all"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => (
                <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && <AssistantAvatar />}
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#00d4ff]/10 text-white/90 border border-[#00d4ff]/20'
                        : 'bg-white/[0.05] text-white/80 border border-white/[0.06]'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex gap-2 justify-start">
                <AssistantAvatar />
                <div className="bg-white/[0.05] border border-white/[0.06] rounded-2xl px-3 py-2 text-sm text-white/40 flex items-center gap-1">
                  <span className="animate-bounce" style={{ animationDelay: '0ms' }}>·</span>
                  <span className="animate-bounce" style={{ animationDelay: '150ms' }}>·</span>
                  <span className="animate-bounce" style={{ animationDelay: '300ms' }}>·</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={e => { e.preventDefault(); send(input); }}
            className="flex items-center gap-2 px-3 py-3 border-t border-white/[0.08]"
          >
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Preguntá sobre tu cartera..."
              className="flex-1 bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-sm text-white/80 placeholder-white/25 outline-none focus:border-[#00d4ff]/40 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-9 h-9 rounded-xl bg-[#00d4ff]/10 border border-[#00d4ff]/20 flex items-center justify-center text-[#00d4ff] hover:bg-[#00d4ff]/20 transition-colors disabled:opacity-30"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2 8l12-6-6 12-2-4-4-2z"/>
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
