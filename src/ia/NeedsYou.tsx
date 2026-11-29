import { Check, ChevronRight } from 'lucide-react';
import type { Contact } from '../App';

// A primeira coisa da tela inicial: quem está esperando o dono agora. Vazio = tudo respondido.
const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return 'agora';
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.round(m / 60)} h`;
  return `${Math.round(m / 1440)} d`;
};

export default function NeedsYou({ contacts, onOpen }: { contacts: Contact[]; onOpen: (phone: string) => void }) {
  const waiting = contacts
    .filter(c => c.status === 'aguardando_humano' || (c.unreadCount || 0) > 0)
    .sort((a, b) => (a.lastInteractionAt < b.lastInteractionAt ? 1 : -1));

  return (
    <section className="g-card p-4 sm:p-5" aria-labelledby="needs-you">
      <div className="flex items-baseline justify-between">
        <h2 id="needs-you" className="text-[17px] font-semibold g-ink">Precisa de você</h2>
        {waiting.length > 0 && <span className="text-[13px] g-muted tabular-nums">{waiting.length}</span>}
      </div>
      {waiting.length === 0 ? (
        <div className="flex items-center gap-3 mt-3 text-[15px] g-muted">
          <span className="w-8 h-8 rounded-full g-ok-bg flex items-center justify-center"><Check className="w-4 h-4" /></span>
          Ninguém esperando. O agente cuida do resto.
        </div>
      ) : (
        <ul className="mt-2 -mx-1.5">
          {waiting.slice(0, 6).map(c => (
            <li key={c.phone}>
              <button onClick={() => onOpen(c.phone)} className="w-full flex items-center gap-3 px-1.5 min-h-[56px] rounded-xl text-left g-row-hover">
                <span className="w-10 h-10 rounded-full g-avatar flex items-center justify-center text-[15px] font-semibold shrink-0">{(c.name || '?').trim().charAt(0).toUpperCase()}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-medium g-ink truncate">{c.name}</span>
                  <span className="block text-[13px] g-muted truncate">{c.company && c.company !== 'Em qualificação' ? c.company : c.phone}</span>
                </span>
                <span className="text-[12px] g-muted tabular-nums shrink-0">{ago(c.lastInteractionAt)}</span>
                <ChevronRight className="w-4 h-4 g-muted shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {waiting.length > 6 && <p className="text-[13px] g-muted mt-2">e mais {waiting.length - 6} em Conversas.</p>}
    </section>
  );
}
