// Marca Girofy: símbolo "G com seta" em duas cores (grafite no claro, papel no escuro) e o nome.
// Regra da marca: nunca G azul, nunca seta de outra cor. O símbolo usa currentColor.
export function GirofyMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="260 280 1020 980" className={className} fill="currentColor" aria-hidden>
      <polygon points="497,299 1085,299 1208,424 1208,601 1046,440 553,440 280,693 280,512" />
      <polygon points="455,561 455,1009 540,1099 743,1099 594,1239 451,1239 280,1068 280,720" />
      <polygon points="855,755 1256,755 1256,1100 1102,1240 1102,973 877,1188 676,1188 996,883 714,883" />
    </svg>
  );
}

export default function GirofyLogo({ className = '', dark = false }: { className?: string; dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`} style={{ color: dark ? '#F7F6F2' : 'var(--g-ink)' }}>
      <GirofyMark className="w-8 h-8" />
      <span className="text-[15px] sm:text-[17px] font-bold tracking-[0.18em] sm:tracking-[0.22em] leading-none uppercase" aria-label="Girofy">Girofy</span>
    </span>
  );
}
