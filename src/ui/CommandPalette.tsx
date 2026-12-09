import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyEvent, type ReactNode } from 'react';
import { Search, CornerDownLeft, MessageSquare, Moon, RefreshCw, Link2 } from 'lucide-react';
import { NAV } from './Nav';
import type { AppTab, Contact } from '../App';

// Cmd/Ctrl + K: ir para qualquer tela, achar uma conversa pelo nome, empresa ou telefone, ou rodar uma ação.
interface Item { id: string; label: string; hint?: string; icon: ReactNode; run: () => void }
interface Props {
  open: boolean; onClose: () => void; contacts: Contact[];
  onTab: (t: AppTab) => void; onContact: (phone: string) => void;
  onTheme: () => void; onSync: () => void; onWhatsApp: () => void;
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export default function CommandPalette({ open, onClose, contacts, onTab, onContact, onTheme, onSync, onWhatsApp }: Props) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { setQ(''); setIdx(0); setTimeout(() => inputRef.current?.focus(), 0); } }, [open]);

  const items = useMemo<Item[]>(() => {
    const go = (fn: () => void) => () => { fn(); onClose(); };
    const base: Item[] = [
      ...NAV.map(n => ({ id: `tab-${n.id}`, label: `Ir para ${n.label}`, icon: <n.Icon className="w-4 h-4" />, run: go(() => onTab(n.id)) })),
      { id: 'sync', label: 'Atualizar dados', icon: <RefreshCw className="w-4 h-4" />, run: go(onSync) },
      { id: 'wa', label: 'Conexão do WhatsApp', icon: <Link2 className="w-4 h-4" />, run: go(onWhatsApp) },
      { id: 'theme', label: 'Trocar tema (automático, escuro, claro)', icon: <Moon className="w-4 h-4" />, run: go(onTheme) },
    ];
    const nq = norm(q.trim());
    if (!nq) return base;
    const people: Item[] = contacts
      .filter(c => norm(`${c.name} ${c.company} ${c.phone}`).includes(nq))
      .slice(0, 8)
      .map(c => ({
        id: `c-${c.phone}`,
        label: c.company && c.company !== 'Em qualificação' ? `${c.name} · ${c.company}` : c.name,
        hint: c.phone,
        icon: <MessageSquare className="w-4 h-4" />,
        run: go(() => onContact(c.phone)),
      }));
    return [...people, ...base.filter(b => norm(b.label).includes(nq))];
  }, [q, contacts, onClose, onTab, onContact, onTheme, onSync, onWhatsApp]);

  useEffect(() => { setIdx(0); }, [q]);
  if (!open) return null;

  const onKey = (e: RKeyEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(i => Math.min(items.length - 1, i + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(0, i - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); items[idx]?.run(); }
    else if (e.key === 'Escape') onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[12vh] px-4 g-scrim" onMouseDown={onClose}>
      <div role="dialog" aria-label="Busca e comandos" className="g-pop w-full max-w-lg overflow-hidden" onMouseDown={e => e.stopPropagation()} onKeyDown={onKey}>
        <div className="flex items-center gap-3 px-4 h-14 border-b g-line">
          <Search className="w-[18px] h-[18px] g-muted shrink-0" />
          <input
            ref={inputRef}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Buscar conversa, tela ou ação"
            className="flex-1 bg-transparent outline-none focus-visible:outline-none text-[16px] g-ink placeholder:g-muted"
            aria-label="Buscar"
          />
          <kbd className="hidden sm:inline text-[11px] g-muted border g-line rounded px-1.5 py-0.5">esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-1.5" role="listbox">
          {items.length === 0 && <li className="px-3 py-6 text-center text-[14px] g-muted">Nada encontrado para “{q}”.</li>}
          {items.map((it, i) => (
            <li key={it.id} role="option" aria-selected={i === idx}>
              <button
                onMouseEnter={() => setIdx(i)}
                onClick={it.run}
                className={`w-full flex items-center gap-3 px-3 h-11 rounded-lg text-left text-[14px] ${i === idx ? 'g-row-on' : ''}`}
              >
                <span className="g-muted shrink-0">{it.icon}</span>
                <span className="flex-1 truncate g-ink">{it.label}</span>
                {it.hint && <span className="text-[12px] g-muted tabular-nums">{it.hint}</span>}
                {i === idx && <CornerDownLeft className="w-3.5 h-3.5 g-muted shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
