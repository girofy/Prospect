import { MessageSquare, BarChart3, Cpu, Settings } from 'lucide-react';
import type { AppTab } from '../App';

// Navegação única: a mesma lista alimenta a barra do desktop e o dock do celular.
export const NAV: { id: AppTab; label: string; Icon: typeof MessageSquare }[] = [
  { id: 'widgets', label: 'Hoje', Icon: BarChart3 },
  { id: 'conversas', label: 'Conversas', Icon: MessageSquare },
  { id: 'ia', label: 'Agente', Icon: Cpu },
  { id: 'ajustes', label: 'Ajustes', Icon: Settings },
];

interface Props { active: AppTab; onSelect: (t: AppTab) => void; badges?: Partial<Record<AppTab, number>> }

export function DesktopNav({ active, onSelect, badges = {} }: Props) {
  return (
    <nav aria-label="Seções" className="hidden sm:block px-8 py-2 g-surface border-b g-line">
      <div className="max-w-7xl mx-auto flex items-center gap-1">
        {NAV.map(({ id, label, Icon }) => {
          const on = active === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={on ? 'page' : undefined}
              className={`flex items-center gap-2 px-3.5 h-10 rounded-xl text-[14px] transition-colors ${on ? 'g-nav-on font-semibold' : 'g-muted hover:g-ink font-medium'}`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{label}</span>
              {!!badges[id] && <span className="g-badge">{badges[id]}</span>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileDock({ active, onSelect, badges = {} }: Props) {
  return (
    <nav aria-label="Seções" className="sm:hidden fixed bottom-0 left-0 right-0 g-dock z-40 px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] flex items-stretch justify-around">
      {NAV.map(({ id, label, Icon }) => {
        const on = active === id;
        return (
          <button
            key={id}
            onClick={() => onSelect(id)}
            aria-current={on ? 'page' : undefined}
            className={`relative flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${on ? 'g-accent font-semibold' : 'g-muted font-medium'}`}
          >
            <Icon className="w-6 h-6" strokeWidth={on ? 2.4 : 1.9} />
            <span className="text-[11px]">{label}</span>
            {!!badges[id] && <span className="g-badge absolute top-1 left-1/2 ml-2">{badges[id]}</span>}
          </button>
        );
      })}
    </nav>
  );
}
