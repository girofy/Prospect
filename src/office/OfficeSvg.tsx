// Escritório isométrico em SVG puro. Roda no navegador, não chama IA. Números e nomes vêm dos leads; andar e tomar café é só animação.
import { memo, useEffect, useState } from 'react';

export interface Posto { valor: number; nomes: string[] }
interface Props { cacador: Posto; abordagem: Posto; retorno: Posto; previa: Posto; voce: Posto; pedido?: string; semWhatsapp?: boolean }

// grade -> tela
const P = (x: number, y: number, z = 0): [number, number] => [(x - y) * 32, (x + y) * 16 - z];
const pts = (...v: [number, number][]) => v.map(p => p.join(',')).join(' ');

function Caixa({ x, y, w, d, h, z = 0, cores }: { x: number; y: number; w: number; d: number; h: number; z?: number; cores: [string, string, string] }) {
  const [topo, esq, dir] = cores;
  return (
    <g stroke="#14161c" strokeWidth="1" strokeLinejoin="round">
      <polygon fill={esq} points={pts(P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h))} />
      <polygon fill={dir} points={pts(P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h))} />
      <polygon fill={topo} points={pts(P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h))} />
    </g>
  );
}

const MADEIRA: [string, string, string] = ['#A8693A', '#7E4A28', '#94592F'];
const BAIA: [string, string, string] = ['#D6D3C8', '#B3B0A4', '#C3C0B5'];
const ESCURO: [string, string, string] = ['#3A3F4C', '#232730', '#2D313C'];

interface Agente { nome: string; cor: string; cabelo: string; pele: string; gx: number; gy: number }
const AGENTES: Agente[] = [
  { nome: 'CAÇADOR', cor: '#1F4EEB', cabelo: '#2A1B12', pele: '#E8B894', gx: 0.4, gy: 0.3 },
  { nome: 'ABORDAGEM', cor: '#2F9E6E', cabelo: '#111214', pele: '#A9714B', gx: 4.2, gy: 0.3 },
  { nome: 'RETORNO', cor: '#D9822B', cabelo: '#8A4B22', pele: '#F0C8A8', gx: 8, gy: 0.3 },
  { nome: 'PRÉVIA', cor: '#7A4FD1', cabelo: '#111214', pele: '#C98F66', gx: 2.6, gy: 5.2 },
  { nome: 'VOCÊ', cor: '#2B2E38', cabelo: '#2A1B12', pele: '#C98F66', gx: 7.4, gy: 5.2 },
];
const CORREDOR = 3.9;
const CAFE: [number, number] = [4.9, 3.8]; // na frente da cafeteira
const COBRANCA: [number, number] = [6.1, 4];
// onde o Gerente para em frente a cada mesa
const PARADA: [number, number][] = [[2.4, 3.3], [6.2, 3.3], [10, 3.3], [6.6, 6.6]];
const lugar = (a: Agente): [number, number] => [a.gx + 1.3, a.gy + 1.75];

function Boneco({ a, andando, copo, sentado, dorme }: { a: Agente; andando?: boolean; copo?: boolean; sentado?: boolean; dorme?: boolean }) {
  return (
    <g shapeRendering="crispEdges">
      <ellipse cx="0" cy="0" rx="13" ry="5" fill="#000" opacity=".25" />
      {sentado ? (
        <g><rect x="-2" y="-12" width="4" height="12" fill="#15171d" /><rect x="-12" y="-16" width="24" height="6" fill="#2D313C" /></g>
      ) : (
        <g><rect x="-7" y="-14" width="6" height="14" fill="#23262f" className={andando ? 'e-perna' : ''} /><rect x="1" y="-14" width="6" height="14" fill="#23262f" className={andando ? 'e-perna e-perna2' : ''} /></g>
      )}
      <g className={dorme ? 'e-dorme' : 'e-respira'} transform={sentado ? 'translate(0 -2)' : undefined}>
        <rect x="-11" y="-36" width="22" height="23" rx="3" fill={a.cor} stroke="#14161c" />
        <rect x="-15" y="-33" width="5" height="14" fill={a.cor} stroke="#14161c" className={sentado && !dorme ? 'e-mao' : ''} />
        <rect x="10" y="-33" width="5" height="14" fill={a.cor} stroke="#14161c" className={sentado && !dorme ? 'e-mao e-mao2' : ''} />
        <rect x="-8" y="-52" width="16" height="16" rx="3" fill={a.pele} stroke="#14161c" />
        <rect x="-9" y="-55" width="18" height={sentado ? 14 : 8} rx="3" fill={a.cabelo} />
        {!sentado && <g fill="#14161c"><rect x="-5" y="-45" width="3" height="3" /><rect x="3" y="-45" width="3" height="3" /></g>}
        {copo && <g><rect x="13" y="-24" width="7" height="8" fill="#fff" stroke="#14161c" /><path d="M16-27q3-3 0-6" stroke="#fff" fill="none" className="e-vapor" /></g>}
      </g>
      {sentado && <rect x="-10" y="-30" width="20" height="17" rx="3" fill="#3A3F4C" stroke="#14161c" />}
    </g>
  );
}

const Cenario = memo(function Cenario() {
  return (
    <g>
      <polygon points={pts(P(0, 0), P(13, 0), P(13, 8), P(0, 8))} fill="#3D4358" />
      {Array.from({ length: 12 }, (_, i) => <polyline key={'x' + i} points={pts(P(i + 1, 0), P(i + 1, 8))} stroke="#474E66" />)}
      {Array.from({ length: 7 }, (_, i) => <polyline key={'y' + i} points={pts(P(0, i + 1), P(13, i + 1))} stroke="#474E66" />)}
      <polygon points={pts(P(0, 0), P(13, 0), P(13, 0, 90), P(0, 0, 90))} fill="#D9D3C3" stroke="#14161c" />
      <polygon points={pts(P(0, 0), P(0, 8), P(0, 8, 90), P(0, 0, 90))} fill="#C8C1AF" stroke="#14161c" />
      {[1.2, 5, 8.8].map(x => <polygon key={x} points={pts(P(x, 0, 38), P(x + 1.8, 0, 38), P(x + 1.8, 0, 76), P(x, 0, 76))} fill="#9FD2F2" stroke="#fff" strokeWidth="3" />)}
      <g transform={`translate(${P(12, 0, 66)})`}><circle r="12" fill="#fff" stroke="#14161c" strokeWidth="2" /><path d="M0 0V-8" stroke="#14161c" strokeWidth="2" className="e-ponteiro" /><path d="M0 0H5" stroke="#14161c" strokeWidth="2" /></g>
      <Caixa x={12.2} y={6.6} w={0.6} d={0.6} h={16} cores={MADEIRA} />
      <g transform={`translate(${P(12.5, 6.9, 16)})`} fill="#3E8E5A" stroke="#14161c"><rect x="-4" y="-30" width="8" height="30" rx="4" /><rect x="-14" y="-24" width="7" height="14" rx="3" /><rect x="7" y="-28" width="7" height="16" rx="3" /></g>
    </g>
  );
});

const Cafeteira = memo(function Cafeteira() {
  return (
    <g>
      <Caixa x={3.9} y={2.8} w={0.9} d={0.6} h={24} cores={MADEIRA} />
      <Caixa x={4.05} y={2.9} w={0.5} d={0.4} h={22} z={24} cores={ESCURO} />
      <g transform={`translate(${P(4.3, 3.1, 50)})`}><path d="M-4 0q4-5 0-10M4 2q4-5 0-10" stroke="#fff" strokeWidth="2" fill="none" className="e-vapor" /></g>
    </g>
  );
});

function Baia({ a, ligado }: { a: Agente; ligado: boolean }) {
  const { gx: x, gy: y } = a;
  const tela = (z: number): [number, number] => P(x + 0.8, y + 0.62, z);
  return (
    <g>
      <Caixa x={x} y={y} w={3} d={0.14} h={34} cores={BAIA} />
      <Caixa x={x} y={y + 0.14} w={0.14} d={2} h={34} cores={BAIA} />
      <Caixa x={x + 0.45} y={y + 0.4} w={2.1} d={0.8} h={22} cores={MADEIRA} />
      <Caixa x={x + 0.7} y={y + 0.55} w={1} d={0.1} h={24} z={24} cores={ESCURO} />
      <polygon points={pts(tela(27), P(x + 1.6, y + 0.66, 27), P(x + 1.6, y + 0.66, 45), tela(45))} fill={ligado ? '#0E2A1E' : '#14161c'} />
      {ligado && [31, 36, 41].map((z, i) => <polyline key={z} points={pts(P(x + 0.9, y + 0.66, z), P(x + 1.5, y + 0.66, z))} stroke="#4ADE80" strokeWidth="2" className="e-pisca" style={{ animationDelay: `${i * 0.3 + x}s` }} />)}
      <Caixa x={x + 1.9} y={y + 0.55} w={0.35} d={0.3} h={5} z={22} cores={ESCURO} />
    </g>
  );
}

type Etapa = 'ida1' | 'ida2' | 'cafe' | 'volta1' | 'volta2';
const ORDEM: Etapa[] = ['ida1', 'ida2', 'cafe', 'volta1', 'volta2'];
const TEMPO: Record<Etapa, number> = { ida1: 1400, ida2: 2800, cafe: 3600, volta1: 2800, volta2: 1400 };

// Um por vez levanta para o café, só de vez em quando. O Fiscal vai atrás e manda voltar.
function useCafe(turma: number[], espera: number, parado: boolean) {
  const [estado, setEstado] = useState<{ n: number; etapa: Etapa | null }>({ n: 0, etapa: null });
  useEffect(() => {
    if (parado) return;
    const { n, etapa } = estado;
    const t = setTimeout(() => {
      if (document.hidden) return setEstado({ ...estado });
      if (!etapa) return setEstado({ n, etapa: 'ida1' });
      const prox = ORDEM[ORDEM.indexOf(etapa) + 1];
      setEstado(prox ? { n, etapa: prox } : { n: n + 1, etapa: null });
    }, etapa ? TEMPO[etapa] : espera);
    return () => clearTimeout(t);
  }, [estado, parado]);
  return { quem: turma[estado.n % turma.length], etapa: parado ? null : estado.etapa };
}

function Andarilho({ a, etapa, cafe }: { a: Agente; etapa: Etapa; cafe: [number, number] }) {
  const casa = lugar(a);
  const destino: Record<Etapa, [number, number]> = { ida1: [casa[0], CORREDOR], ida2: [cafe[0], CORREDOR], cafe, volta1: [casa[0], CORREDOR], volta2: casa };
  const [pos, setPos] = useState<[number, number]>(casa);
  const [x, y] = destino[etapa];
  useEffect(() => { const id = requestAnimationFrame(() => setPos([x, y])); return () => cancelAnimationFrame(id); }, [x, y]);
  const [sx, sy] = P(pos[0], pos[1]);
  return (
    <g style={{ transform: `translate(${sx}px,${sy}px)`, transition: `transform ${TEMPO[etapa]}ms linear` }}>
      <Boneco a={a} andando={etapa !== 'cafe'} copo={etapa === 'cafe' || etapa.startsWith('volta')} />
    </g>
  );
}

// Passa de mesa em mesa distribuindo a tarefa (regra fixa sobre os números, sem IA). Se alguém está no café, vai cobrar.
function Gerente({ vez, ordem, cobrando }: { vez: number; ordem: string; cobrando: boolean }) {
  const [x, y] = cobrando ? COBRANCA : PARADA[vez];
  const [chegou, setChegou] = useState(false);
  useEffect(() => {
    setChegou(false);
    const t = setTimeout(() => setChegou(true), 1800);
    return () => clearTimeout(t);
  }, [x, y]);
  const [sx, sy] = P(x, y);
  const fala = cobrando ? 'Volta pra mesa!' : ordem;
  const larg = fala.length * 6.8 + 16;
  return (
    <g style={{ transform: `translate(${sx}px,${sy}px)`, transition: 'transform 1800ms linear' }}>
      <Boneco a={{ ...AGENTES[0], cor: '#C0392B', cabelo: '#111214' }} andando={!chegou} />
      <g shapeRendering="crispEdges"><rect x="-22" y="-28" width="11" height="14" fill="#fff" stroke="#14161c" /><path d="M-20-23h7M-20-19h7" stroke="#14161c" /></g>
      <g fontFamily="ui-monospace,Menlo,monospace" textAnchor="middle" fontWeight="700" fontSize="11">
        <text y="-61" fill="#FCA5A5" stroke="#14161c" strokeWidth="3" paintOrder="stroke">GERENTE</text>
        {chegou && (
          <g className="e-respira">
            <rect x={-larg / 2} y="-97" width={larg} height="22" rx="7" fill="#fff" stroke="#C0392B" strokeWidth="2" />
            <text y="-82" fill="#7F1D1D">{fala}</text>
          </g>
        )}
      </g>
    </g>
  );
}

const curto = (s: string, n = 24) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

// Quem vai até a sua mesa quando um lead pede gente. Fica lá até você abrir ou adiar.
const PORTA: [number, number] = [11.4, CORREDOR];
const MESA_VOCE: [number, number] = [10.3, 6.4];
function Mensageiro({ nome }: { nome: string }) {
  const [chegou, setChegou] = useState(false);
  const [andando, setAndando] = useState(true);
  useEffect(() => {
    const a = requestAnimationFrame(() => requestAnimationFrame(() => setChegou(true)));
    const b = setTimeout(() => setAndando(false), 2600);
    return () => { cancelAnimationFrame(a); clearTimeout(b); };
  }, []);
  const [sx, sy] = P(...(chegou ? MESA_VOCE : PORTA));
  return (
    <g style={{ transform: `translate(${sx}px,${sy}px)`, transition: 'transform 2500ms linear' }}>
      <Boneco a={{ ...AGENTES[1], cor: '#B45309' }} andando={andando} />
      {!andando && (
        <g className="e-respira" fontFamily="ui-monospace,Menlo,monospace" textAnchor="middle">
          <rect x="-78" y="-98" width="156" height="36" rx="8" fill="#FFF7E6" stroke="#F59E0B" strokeWidth="2" />
          <path d="M-6-62h12L0-55z" fill="#F59E0B" />
          <text y="-83" fontSize="11" fontWeight="700" fill="#111214">{curto(nome, 22)}</text>
          <text y="-69" fontSize="11" fill="#7C4A03">quer falar com você</text>
        </g>
      )}
    </g>
  );
}

export default function OfficeSvg({ cacador, abordagem, retorno, previa, voce, pedido, semWhatsapp }: Props) {
  const postos = [cacador, abordagem, retorno, previa, voce];
  const legendas = ['com material', 'na fila', 'esfriaram', 'dá pra montar', 'para fechar'];
  const [parado, setParado] = useState(() => localStorage.getItem('girofy_escritorio') === 'parado');
  const turmas = [useCafe([0, 3, 1, 2], 12000, parado)];
  const noCafe = turmas[0].etapa === 'cafe';
  useEffect(() => { if (parado) return; const t = setInterval(() => !document.hidden && setPasso(p => p + 1), 2200); return () => clearInterval(t); }, [parado]);
  const andando = (i: number) => turmas.some(t => t.etapa !== null && t.quem === i);
  const alternar = () => { localStorage.setItem('girofy_escritorio', parado ? '' : 'parado'); setParado(!parado); };
  const [passo, setPasso] = useState(0);

  const q = (v: number, t: string, nada: string) => (v ? `${t}: ${v}` : nada);
  const ordens = [
    q(cacador.valor, 'Conferir fotos', 'Achar lead com foto'),
    semWhatsapp ? 'Religar o WhatsApp' : q(abordagem.valor, 'Chamar a fila', 'Fila vazia'),
    semWhatsapp ? 'Religar o WhatsApp' : q(retorno.valor, 'Retomar frios', 'Ninguém esfriou'),
    q(previa.valor, 'Montar prévias', 'Sem prévia hoje'),
  ];
  const vez = parado ? 0 : Math.floor(passo / 3) % ordens.length;

  const baia = (i: number) => {
    const a = AGENTES[i];
    const fora = andando(i);
    return (
      <g key={a.nome}>
        <Baia a={a} ligado={!fora && postos[i].valor > 0} />
        {!fora && i !== 4 && <g transform={`translate(${P(...lugar(a))})`}><Boneco a={a} sentado dorme={postos[i].valor === 0} /></g>}
      </g>
    );
  };
  const placa = (i: number) => {
    const a = AGENTES[i];
    const [x, y] = P(a.gx + 1.5, a.gy + 0.3, 84);
    const erro = semWhatsapp && (i === 1 || i === 2); // quem depende do WhatsApp
    const estado = erro ? 'sem WhatsApp' : andando(i) ? 'no café' : postos[i].valor ? `${postos[i].valor} ${legendas[i]}` : 'parado';
    const cor = erro ? '#F87171' : i === 4 && pedido ? '#FBBF24' : postos[i].valor ? '#4ADE80' : '#9CA3AF';
    return (
      <g key={a.nome} transform={`translate(${x} ${y})`} fontFamily="ui-monospace,Menlo,monospace" textAnchor="middle" fill={cor} className={erro ? 'e-alerta' : ''}>
        <path d="M-6 17h12L0 24z" />
        <rect x="-62" y="-18" width="124" height="35" rx="3" fill="#0B0D10" stroke={cor} strokeWidth="1.5" />
        <text y="-4" fontSize="12" fontWeight="700">{a.nome}</text>
        <text y="11" fontSize="11">{estado}</text>
      </g>
    );
  };

  return (
    <div>
    <div className={`overflow-x-auto g-vivo${parado ? ' o-parado' : ''}`} ref={el => { if (el && !el.dataset.c) { el.dataset.c = '1'; el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; } }}>
      <svg viewBox="-272 -108 704 456" className="block w-full min-w-[620px] h-auto rounded-2xl" style={{ background: '#171A24' }} role="img" aria-label={`Escritório: ${cacador.valor} leads aprovados pelo Caçador, ${voce.valor} esperando você`}>
        <style>{`
          .e-respira{animation:er 2.6s ease-in-out infinite}@keyframes er{50%{transform:translateY(-1.5px)}}
          .e-dorme{animation:ed 4s ease-in-out infinite}@keyframes ed{50%{transform:translateY(3px)}}
          .e-mao{animation:em .34s steps(2) infinite}.e-mao2{animation-delay:.17s}@keyframes em{50%{transform:translateY(-4px)}}
          .e-perna{animation:ep .44s steps(2) infinite}.e-perna2{animation-delay:.22s}@keyframes ep{50%{transform:translateY(-4px)}}
          .e-alerta{animation:ei 1s steps(2) infinite}
          .e-pisca{animation:ei 1.2s steps(2) infinite}@keyframes ei{50%{opacity:.15}}
          .e-vapor{animation:ev 1.8s ease-out infinite}@keyframes ev{from{opacity:0;transform:translateY(5px)}40%{opacity:.8}to{opacity:0;transform:translateY(-8px)}}
          .e-ponteiro{animation:eg 12s linear infinite}@keyframes eg{to{transform:rotate(360deg)}}
          .o-parado *{animation:none!important;transition:none!important}
        `}</style>
        <Cenario />
        {[0, 1, 2].map(baia)}
        <Cafeteira />
        {turmas.map(t => t.etapa && <g key={t.quem}><Andarilho a={AGENTES[t.quem]} etapa={t.etapa} cafe={CAFE} /></g>)}
        {[3, 4].map(baia)}
        {pedido && <polyline points={pts(P(...PORTA), P(...MESA_VOCE))} fill="none" stroke="#FBBF24" strokeWidth="3" strokeDasharray="4 8" />}
        {[0, 1, 2, 3, 4].map(placa)}
        {pedido && <g key={pedido}><Mensageiro nome={pedido} /></g>}
        <Gerente vez={vez} ordem={ordens[vez]} cobrando={noCafe} />
        <g fontFamily="ui-monospace,Menlo,monospace" fontSize="11">
          <g transform="translate(-264 -100)">
            <rect width="232" height={98} rx="4" fill="#0B0D10" stroke="#5B6478" />
            <rect width="232" height="16" rx="4" fill="#3A4252" /><text x="8" y="12" fill="#fff">PLANO DO GERENTE</text>
            {ordens.map((o, i) => <text key={i} x="8" y={33 + i * 18} fill={i === vez ? '#fff' : '#9CA3AF'}><tspan fill={['#60A5FA', '#4ADE80', '#FBBF24', '#C4B5FD'][i]}>{AGENTES[i].nome.slice(0, 5)}: </tspan>{o}</text>)}
          </g>
          <g transform="translate(-264 272)">
            <rect width="176" height="66" rx="4" fill="#0B0D10" stroke="#5B6478" />
            <text x="8" y="17" fill="#fff">CONSUMO DESTA TELA</text>
            <path d="M8 46H168" stroke="#4ADE80" strokeWidth="2" />
            <text x="8" y="60" fill="#4ADE80">0 tokens de IA</text>
          </g>
        </g>
      </svg>
    </div>
    <button onClick={alternar} aria-pressed={parado} className="mt-2 min-h-[40px] px-4 rounded-full text-[13px] font-medium g-surface g-ink">{parado ? 'Ligar movimento' : 'Pausar movimento'}</button>
    </div>
  );
}
