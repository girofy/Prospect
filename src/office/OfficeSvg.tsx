// O escritório desenhado em SVG. Os números e os nomes nos balões vêm dos leads; o movimento é só ilustração.
import { useEffect, useState } from 'react';

export interface Posto { valor: number; nomes: string[] }
interface Props { cacador: Posto; abordagem: Posto; retorno: Posto; previa: Posto; voce: Posto }

const curto = (s: string) => (s.length > 20 ? `${s.slice(0, 19)}…` : s);

function Mesa({ x, y, nome, legenda, cor, posto, i, passo }: { x: number; y: number; nome: string; legenda: string; cor: string; posto: Posto; i: number; passo: number }) {
  const ocupado = posto.valor > 0;
  const fala = posto.nomes.length ? curto(posto.nomes[passo % posto.nomes.length]) : '';
  const vez = passo % 5 === i; // um balão por vez, para não poluir
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="80" cy="142" rx="74" ry="9" fill="#000" opacity=".08" />
      <g className={ocupado ? 'o-corpo' : 'o-dorme'} style={{ animationDelay: `${i * -0.7}s` }}>
        <path d="M50 96c0-28 14-40 30-40s30 12 30 40z" fill={cor} />
        <g className={ocupado ? 'o-cabeca' : ''} style={{ animationDelay: `${i * -1.3}s` }}>
          <circle cx="80" cy="34" r="19" fill="#E8B894" />
          <path d="M61 31c2-26 36-26 38 0-10-10-28-10-38 0z" fill="#111214" />
          {ocupado ? (
            <g className="o-pisca" style={{ animationDelay: `${i * -0.9}s` }}><circle cx="73" cy="36" r="2.4" fill="#111214" /><circle cx="87" cy="36" r="2.4" fill="#111214" /></g>
          ) : <path d="M69 36h8M83 36h8" stroke="#111214" strokeWidth="2" />}
        </g>
      </g>
      <rect x="54" y="70" width="52" height="30" rx="5" fill="#3A3D44" />
      {ocupado && [76, 83, 90].map((ly, n) => <rect key={ly} x="61" y={ly} width="38" height="3" rx="1.5" fill="#4F8CFF" className="o-linha" style={{ animationDelay: `${n * 0.35 - i}s` }} />)}
      <rect x="12" y="98" width="136" height="12" rx="6" fill="#C9C5BA" />
      {ocupado && [38, 122].map((mx, n) => <circle key={mx} cx={mx} cy="96" r="7" fill="#E8B894" className="o-mao" style={{ animationDelay: `${n * 0.18}s` }} />)}
      <path d="M24 110v30M136 110v30" stroke="#C9C5BA" strokeWidth="6" strokeLinecap="round" />
      {!ocupado && <text x="106" y="20" fontSize="14" fill="currentColor" className="o-zzz">z z</text>}
      {vez && fala && (
        <g className="o-balao" key={passo}>
          <rect x="6" y="-30" width="148" height="28" rx="14" fill="#fff" stroke="#4F8CFF" />
          <text x="80" y="-11" textAnchor="middle" fontSize="12" fontWeight="600" fill="#111214">{fala}</text>
        </g>
      )}
      <text x="80" y="166" textAnchor="middle" fontSize="15" fontWeight="700" fill="currentColor">{nome}</text>
      <text x="80" y="185" textAnchor="middle" fontSize="12" fill="currentColor" opacity=".65">{posto.valor} {legenda}</text>
    </g>
  );
}

export default function OfficeSvg({ cacador, abordagem, retorno, previa, voce }: Props) {
  const [passo, setPasso] = useState(0);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setPasso(p => p + 1); }, 1800);
    return () => clearInterval(t);
  }, []);
  const fluxo = 'M100 112 H560 C650 112 650 322 560 322 H210';
  return (
    <svg viewBox="0 -36 660 456" className="w-full max-w-2xl mx-auto block h-auto g-ink" role="img" aria-label={`Escritório: ${cacador.valor} leads aprovados pelo Caçador, ${voce.valor} esperando você`}>
      <style>{`
        .o-corpo{animation:oc 2.2s ease-in-out infinite}@keyframes oc{50%{transform:translateY(-5px)}}
        .o-dorme{animation:od 4s ease-in-out infinite}@keyframes od{50%{transform:translateY(4px)}}
        .o-cabeca{animation:ok 5s ease-in-out infinite;transform-origin:80px 50px}@keyframes ok{20%{transform:rotate(-9deg)}55%{transform:rotate(8deg)}80%{transform:rotate(0)}}
        .o-pisca{animation:op 3.4s infinite;transform-origin:80px 36px}@keyframes op{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
        .o-mao{animation:om .36s ease-in-out infinite alternate}@keyframes om{to{transform:translateY(-6px)}}
        .o-linha{animation:ol 1.4s ease-in-out infinite;transform-origin:61px 0}@keyframes ol{0%{transform:scaleX(.1)}70%,100%{transform:scaleX(1)}}
        .o-fluxo{animation:of 1s linear infinite}@keyframes of{to{stroke-dashoffset:-24}}
        .o-zzz{animation:oz 2.6s ease-in-out infinite}@keyframes oz{from{opacity:0;transform:translateY(8px)}50%{opacity:.8}to{opacity:0;transform:translateY(-10px)}}
        .o-balao{animation:ob .35s ease-out}@keyframes ob{from{opacity:0;transform:translateY(8px)}}
        @media (prefers-reduced-motion:reduce){svg [class^=o-]{animation:none}.o-bilhete{display:none}}
      `}</style>
      <path d={fluxo} fill="none" stroke="#4F8CFF" strokeWidth="3" strokeDasharray="6 18" strokeLinecap="round" className="o-fluxo" opacity=".6" />
      <Mesa x={20} y={10} i={0} passo={passo} nome="Caçador" posto={cacador} legenda="com material" cor="#1F4EEB" />
      <Mesa x={250} y={10} i={1} passo={passo} nome="Abordagem" posto={abordagem} legenda="na fila" cor="#2F9E6E" />
      <Mesa x={480} y={10} i={2} passo={passo} nome="Retorno" posto={retorno} legenda="esfriaram" cor="#D9822B" />
      <Mesa x={370} y={220} i={3} passo={passo} nome="Prévia" posto={previa} legenda="dá pra montar" cor="#0F27B8" />
      <Mesa x={130} y={220} i={4} passo={passo} nome="Você" posto={voce} legenda="para fechar" cor="#5A5E68" />
      {[0, 3, 6].map(atraso => (
        <g key={atraso} className="o-bilhete">
          <rect x="-13" y="-9" width="26" height="18" rx="3" fill="#fff" stroke="#1F4EEB" strokeWidth="2" />
          <path d="M-13-8L0 2 13-8" fill="none" stroke="#1F4EEB" strokeWidth="2" />
          <animateMotion dur="9s" begin={`-${atraso}s`} repeatCount="indefinite" path={fluxo} />
        </g>
      ))}
    </svg>
  );
}
