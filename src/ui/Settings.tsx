import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';

// Ajustes organizados como no iOS: cada assunto numa caixinha com linhas.
export function SettingsGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="px-2 mb-2 text-[13px] font-semibold uppercase tracking-wide g-muted">{title}</h2>
      <div className="g-card g-divide overflow-hidden">{children}</div>
      {hint && <p className="px-2 mt-2 text-[12px] g-muted">{hint}</p>}
    </section>
  );
}

export function SettingsRow({ icon, label, hint, right, onClick }: { icon?: ReactNode; label: string; hint?: string; right?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      {icon && <span className="w-9 h-9 rounded-xl g-sunken-bg flex items-center justify-center shrink-0 g-ink">{icon}</span>}
      <span className="flex-1 min-w-0 text-left">
        <span className="block text-[15px] font-medium g-ink">{label}</span>
        {hint && <span className="block text-[13px] g-muted leading-snug">{hint}</span>}
      </span>
      {right}
      {onClick && !right && <ChevronRight className="w-4 h-4 g-muted shrink-0" />}
    </>
  );
  const cls = 'w-full flex items-center gap-3 px-4 min-h-[60px] py-2';
  return onClick ? <button type="button" onClick={onClick} className={`${cls} g-row-hover`}>{inner}</button> : <div className={cls}>{inner}</div>;
}
