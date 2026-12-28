import type { ReactNode } from 'react';
import { MessageSquare, LayoutDashboard, Cpu, Settings, PanelLeftClose, PanelLeftOpen, Building2 } from 'lucide-react';
import type { AppTab } from '../App';

// Navegação única: a mesma lista alimenta a barra do desktop e o dock do celular.
export const NAV: { id: AppTab; label: string; Icon: typeof MessageSquare }[] = [
  { id: 'widgets', label: 'Hoje', Icon: LayoutDashboard },
  { id: 'conversas', label: 'Conversas', Icon: MessageSquare },
  { id: 'escritorio', label: 'Escritório', Icon: Building2 },
  { id: 'ia', label: 'Agente', Icon: Cpu },
  { id: 'ajustes', label: 'Ajustes', Icon: Settings },
];

interface Props { active: AppTab; onSelect: (t: AppTab) => void; badges?: Partial<Record<AppTab, number>> }

export function Sidebar({ active, onSelect, badges = {}, collapsed, onToggle, logo }: Props & { collapsed: boolean; onToggle: () => void; logo: ReactNode }) {
  return (
    <aside className="g-side" aria-label="Menu lateral">
      <div className={`flex items-center h-11 mb-4 ${collapsed ? 'justify-center' : 'px-1.5'}`}>{collapsed ? <span className="scale-90">{logo}</span> : logo}</div>
      <nav aria-label="Seções" className="flex flex-col gap-1">
        {NAV.map(({ id, label, Icon }) => {
          const on = active === id;
          return (
            <button
              key={id}
              onClick={() => onSelect(id)}
              aria-current={on ? 'page' : undefined}
              title={collapsed ? label : undefined}
              className={`relative flex items-center gap-3 h-11 rounded-xl text-[15px] transition-colors ${collapsed ? 'justify-center' : 'px-3'} ${on ? 'g-nav-on font-semibold' : 'g-muted hover:g-row-on font-medium'}`}
            >
              <Icon className="w-[20px] h-[20px] shrink-0" strokeWidth={on ? 2.3 : 1.9} />
              {!collapsed && <span className="truncate">{label}</span>}
              {!!badges[id] && (collapsed ? <span className="g-badge absolute top-1 right-1.5" style={{ minWidth: 16, height: 16, fontSize: 10 }}>{badges[id]}</span> : <span className="g-badge ml-auto">{badges[id]}</span>)}
            </button>
          );
        })}
      </nav>
      <button
        onClick={onToggle}
        aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
        title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        className={`mt-auto flex items-center gap-3 h-11 rounded-xl g-muted hover:g-row-on text-[14px] ${collapsed ? 'justify-center' : 'px-3'}`}
      >
        {collapsed ? <PanelLeftOpen className="w-[20px] h-[20px]" /> : <><PanelLeftClose className="w-[20px] h-[20px]" /><span>Recolher</span></>}
      </button>
    </aside>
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
            className={`relative flex-1 min-h-[52px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${on ? 'g-ink font-semibold' : 'g-muted font-medium'}`}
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
