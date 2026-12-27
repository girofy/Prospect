// O escritório desenhado em SVG. Cada mesa mostra um número real dos leads.
interface Props { cacador: number; abordagem: number; retorno: number; previa: number; voce: number }

function Mesa({ x, y, nome, valor, legenda, cor, destaque }: { x: number; y: number; nome: string; valor: number; legenda: string; cor: string; destaque?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="80" cy="142" rx="74" ry="9" fill="#000" opacity=".08" />
      <g className="g-bob">
        <circle cx="80" cy="34" r="19" fill="#E8B894" />
        <path d="M61 31c2-26 36-26 38 0-10-10-28-10-38 0z" fill="#111214" />
        <path d="M50 96c0-28 14-40 30-40s30 12 30 40z" fill={cor} />
        <circle cx="73" cy="35" r="2" fill="#111214" /><circle cx="87" cy="35" r="2" fill="#111214" />
      </g>
      <rect x="54" y="70" width="52" height="30" rx="5" fill={destaque ? '#1F4EEB' : '#3A3D44'} />
      <rect x="12" y="98" width="136" height="12" rx="6" fill="#C9C5BA" />
      <path d="M24 110v30M136 110v30" stroke="#C9C5BA" strokeWidth="6" strokeLinecap="round" />
      <text x="80" y="166" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">{nome}</text>
      <text x="80" y="185" textAnchor="middle" fontSize="12" fill="currentColor" opacity=".65">{valor} {legenda}</text>
    </g>
  );
}

export default function OfficeSvg({ cacador, abordagem, retorno, previa, voce }: Props) {
  const fluxo = 'M110 75 H550 C640 75 640 285 550 285 H230';
  return (
    <svg viewBox="0 0 660 420" className="w-full max-w-2xl mx-auto block h-auto g-ink" role="img" aria-label={`Escritório: ${cacador} leads aprovados pelo Caçador, ${voce} esperando você`}>
      <style>{`.g-bob{animation:gbob 3s ease-in-out infinite}@keyframes gbob{50%{transform:translateY(-3px)}}.g-fluxo{animation:gfluxo 1.4s linear infinite}@keyframes gfluxo{to{stroke-dashoffset:-24}}@media (prefers-reduced-motion:reduce){.g-bob,.g-fluxo{animation:none}}`}</style>
      <path d={fluxo} fill="none" stroke="#4F8CFF" strokeWidth="3" strokeDasharray="6 18" strokeLinecap="round" className="g-fluxo" />
      <Mesa x={20} y={10} nome="Caçador" valor={cacador} legenda="com material" cor="#1F4EEB" />
      <Mesa x={250} y={10} nome="Abordagem" valor={abordagem} legenda="na fila" cor="#2F9E6E" />
      <Mesa x={480} y={10} nome="Retorno" valor={retorno} legenda="esfriaram" cor="#D9822B" />
      <Mesa x={370} y={220} nome="Prévia" valor={previa} legenda="dá pra montar" cor="#0F27B8" />
      <Mesa x={130} y={220} nome="Você" valor={voce} legenda="para fechar" cor="#111214" destaque />
    </svg>
  );
}
