import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Send, MessageCircle, CalendarCheck, Flame, Target, CheckCheck, Trophy, Crown, Zap, Lock, RefreshCw, CloudOff } from 'lucide-react';
import NeedsYou from '../ia/NeedsYou';
import type { Contact } from '../App';

// Tela inicial: o que precisa de você, o seu progresso (nível, missões, conquistas) e o funil.
// Tudo calculado com os números reais do sistema (/api/metrics). Nada de dado inventado.

interface Metrics {
  agente: { enviados_hoje: number; teto_diario: number; na_fila: number; dentro_da_janela: boolean; whatsapp: string };
  resumo: { conversas_iniciadas: number; conversas_com_resposta: number; taxa_de_resposta: number };
  status: Record<string, number>;
  porDia: { dia: string; enviadas: number; respostas: number; abordagens: number }[];
  vitorias_total: number;
  aguardando_voce: number;
}

const TZ = 'America/Bahia';
const dayKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const TITLES = ['Iniciante', 'Aprendiz', 'Prospector', 'Negociador', 'Fechador', 'Estrategista', 'Mestre', 'Lenda'];

// XP: abordagem 1, resposta 10, reunião 50. Nível n começa em 40·(n−1)² XP.
function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 40)) + 1;
  const base = 40 * (level - 1) ** 2;
  const next = 40 * level ** 2;
  return { level, title: TITLES[Math.min(level - 1, TITLES.length - 1)], base, next, pct: Math.min(1, (xp - base) / (next - base)) };
}

function Ring({ pct, size = 96, stroke = 9, children }: { pct: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--g-sunken)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--g-accent)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.02, Math.min(1, pct)))} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

function Box({ title, aside, children, className = '' }: { title: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`g-card p-5 ${className}`}>
      <div className="flex items-baseline justify-between mb-3">
        <h2 className="text-[17px] font-semibold g-ink">{title}</h2>
        {aside && <span className="text-[13px] g-muted tabular-nums">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export default function Home({ contacts, onOpen, showGame, setShowGame }: { contacts: Contact[]; onOpen: (phone: string) => void; showGame: boolean; setShowGame: (v: boolean) => void }) {
  const [m, setM] = useState<Metrics | null>(null);
  const [err, setErr] = useState(false);

  const load = useCallback(() => {
    fetch('/api/metrics').then(r => (r.ok ? r.json() : Promise.reject())).then(j => { setM(j); setErr(false); }).catch(() => setErr(true));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60_000); return () => clearInterval(t); }, [load]);

  const hojeRaw = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
  const hojeStr = hojeRaw.charAt(0).toUpperCase() + hojeRaw.slice(1);

  const header = (
    <div className="pt-1">
      <p className="text-[13px] g-muted">{hojeStr}</p>
      <h1 className="text-[34px] leading-tight font-bold tracking-tight g-ink">Hoje</h1>
    </div>
  );

  if (!m) {
    return (
      <div className="space-y-4 w-full">
        {header}
        <NeedsYou contacts={contacts} onOpen={onOpen} />
        {err ? (
          <section className="g-card p-5 flex items-center gap-4">
            <CloudOff className="w-6 h-6 g-muted shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium g-ink">Sem conexão com o servidor</p>
              <p className="text-[13px] g-muted">Seu progresso aparece assim que o sistema voltar.</p>
            </div>
            <button onClick={load} className="g-btn"><RefreshCw className="w-4 h-4" />Tentar de novo</button>
          </section>
        ) : <div className="g-card h-48 animate-pulse" aria-label="Carregando" />}
      </div>
    );
  }

  const today = dayKey(new Date());
  const byDay = new Map<string, Metrics['porDia'][number]>(m.porDia.map(d => [d.dia, d]));
  const hoje = byDay.get(today);
  const respHoje = hoje?.respostas || 0;
  const reunioes = m.status.reuniao_marcada || 0;
  const iniciadas = m.resumo.conversas_iniciadas;
  const comResposta = m.resumo.conversas_com_resposta;
  const xp = iniciadas + comResposta * 10 + reunioes * 50;
  const lv = levelOf(xp);

  const days = Array.from({ length: 28 }, (_, i) => {
    const k = dayKey(new Date(Date.now() - (27 - i) * 86_400_000));
    const v = byDay.get(k);
    return { k, ab: v?.abordagens || 0, resp: v?.respostas || 0, isToday: k === today };
  });
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) { if (days[i].ab > 0) streak++; else if (days[i].isToday) continue; else break; }

  const missions = [
    { t: `Enviar ${m.agente.teto_diario} abordagens`, now: m.agente.enviados_hoje, goal: m.agente.teto_diario },
    { t: 'Zerar quem espera você', now: m.aguardando_voce === 0 ? 1 : 0, goal: 1, note: m.aguardando_voce ? `${m.aguardando_voce} esperando` : undefined },
    { t: 'Conseguir uma resposta', now: Math.min(1, respHoje), goal: 1 },
  ];

  const achievements = [
    { t: 'Primeiro passo', d: '1 abordagem', Icon: Send, now: iniciadas, goal: 1 },
    { t: 'Em ritmo', d: '100 abordagens', Icon: Zap, now: iniciadas, goal: 100 },
    { t: 'Máquina', d: '500 abordagens', Icon: Target, now: iniciadas, goal: 500 },
    { t: 'Alguém ouviu', d: '1 resposta', Icon: MessageCircle, now: comResposta, goal: 1 },
    { t: 'Conversa viva', d: '25 respostas', Icon: CheckCheck, now: comResposta, goal: 25 },
    { t: 'Fechou agenda', d: '1 reunião', Icon: CalendarCheck, now: reunioes, goal: 1 },
    { t: 'Constância', d: '7 dias seguidos', Icon: Flame, now: streak, goal: 7 },
    { t: 'Dia cheio', d: 'bater o teto do dia', Icon: Trophy, now: m.agente.enviados_hoje, goal: m.agente.teto_diario },
    { t: 'Lenda', d: '10 reuniões', Icon: Crown, now: reunioes, goal: 10 },
  ];
  const unlocked = achievements.filter(a => a.now >= a.goal).length;

  const funnel: { k: string; label: string }[] = [
    { k: 'novo', label: 'Na fila' }, { k: 'em_conversa', label: 'Em conversa' }, { k: 'aguardando_humano', label: 'Precisa de você' },
    { k: 'qualificado', label: 'Qualificado' }, { k: 'reuniao_marcada', label: 'Reunião marcada' }, { k: 'esfriou', label: 'Esfriou' },
  ];
  const fmax = Math.max(1, ...funnel.map(f => m.status[f.k] || 0));
  const statusLabel = m.agente.whatsapp !== 'open' ? 'WhatsApp desconectado' : m.agente.dentro_da_janela ? 'Agente prospectando' : 'Fora do horário de envio';

  return (
    <div className="space-y-4 w-full">
      {header}

      {/* Nível */}
      {showGame && (
        <section className="g-card g-block p-5 flex items-center gap-5">
          <Ring pct={lv.pct} size={104} stroke={10}>
            <div className="text-center leading-none">
              <div className="text-[11px] g-muted uppercase tracking-wide">Nível</div>
              <div className="text-[34px] font-bold g-ink tabular-nums mt-0.5">{lv.level}</div>
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-[20px] font-semibold g-ink">{lv.title}</p>
            <p className="text-[13px] g-muted tabular-nums">{xp} XP · faltam {Math.max(0, lv.next - xp)} para o nível {lv.level + 1}</p>
            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="g-chip"><Flame className="w-3.5 h-3.5" />{streak} {streak === 1 ? 'dia' : 'dias'} seguidos</span>
              <span className="g-chip">{m.agente.enviados_hoje}/{m.agente.teto_diario} hoje</span>
              <span className={`g-chip ${m.agente.whatsapp === 'open' ? '' : 'g-chip-warn'}`}>{statusLabel}</span>
            </div>
          </div>
        </section>
      )}

      <div className="grid gap-4 grid-cols-[minmax(0,1fr)] lg:grid-cols-[repeat(2,minmax(0,1fr))] items-start">
        <NeedsYou contacts={contacts} onOpen={onOpen} />

        {showGame && (
          <Box title="Missões de hoje" aside={`${missions.filter(x => x.now >= x.goal).length} de ${missions.length}`}>
            <ul className="space-y-4">
              {missions.map(x => {
                const done = x.now >= x.goal;
                return (
                  <li key={x.t}>
                    <div className="flex items-center justify-between gap-3 text-[15px]">
                      <span className={done ? 'g-ink font-medium' : 'g-ink'}>{x.t}</span>
                      <span className={`text-[12px] tabular-nums ${done ? 'g-ok-text' : 'g-muted'}`}>{done ? 'feita' : x.note || `${x.now}/${x.goal}`}</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full g-track overflow-hidden" role="progressbar" aria-valuenow={Math.min(x.now, x.goal)} aria-valuemin={0} aria-valuemax={x.goal} aria-label={x.t}>
                      <div className={`h-full rounded-full ${done ? 'g-ok-fill' : 'g-fill'}`} style={{ width: `${Math.min(100, (x.now / Math.max(1, x.goal)) * 100)}%`, transition: 'width .6s ease' }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Box>
        )}

        <Box title="Funil" aside={`${(Object.values(m.status) as number[]).reduce((a, b) => a + b, 0)} contatos`}>
          <ul className="space-y-3">
            {funnel.map(f => {
              const n = m.status[f.k] || 0;
              return (
                <li key={f.k} className="flex items-center gap-3">
                  <span className="w-[116px] shrink-0 text-[13px] g-muted truncate">{f.label}</span>
                  <div className="flex-1 h-2 rounded-full g-track overflow-hidden"><div className="h-full rounded-full g-fill" style={{ width: `${(n / fmax) * 100}%`, transition: 'width .6s ease' }} /></div>
                  <span className="w-10 text-right text-[14px] font-medium g-ink tabular-nums">{n}</span>
                </li>
              );
            })}
          </ul>
          <p className="text-[12px] g-muted mt-4">Taxa de resposta: <span className="g-ink font-medium tabular-nums">{m.resumo.taxa_de_resposta}%</span></p>
        </Box>

        {showGame && (
          <Box title="Conquistas" aside={`${unlocked} de ${achievements.length}`}>
            <ul className="grid grid-cols-3 gap-2.5">
              {achievements.map(a => {
                const ok = a.now >= a.goal;
                return (
                  <li key={a.t} className={`rounded-2xl p-3 text-center ${ok ? 'g-ach-on' : 'g-ach-off'}`} title={`${a.t}: ${a.d}`}>
                    <div className="mx-auto w-10 h-10 rounded-full flex items-center justify-center g-ach-ic">{ok ? <a.Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}</div>
                    <p className="text-[12px] font-medium g-ink mt-2 leading-tight">{a.t}</p>
                    <p className="text-[11px] g-muted leading-tight mt-0.5 tabular-nums">{ok ? 'conquistada' : `${Math.min(a.now, a.goal)}/${a.goal}`}</p>
                  </li>
                );
              })}
            </ul>
          </Box>
        )}
      </div>

      {showGame && (
        <Box title="Últimos 28 dias" aside={`${m.vitorias_total} respostas no total`}>
          <div className="grid grid-cols-14 gap-1.5" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }} role="img" aria-label={`${streak} dias seguidos com prospecção`}>
            {days.map(d => <div key={d.k} title={`${d.k}: ${d.ab} abordagens, ${d.resp} respostas`} className={`aspect-square rounded-md ${d.ab === 0 ? 'g-day-0' : d.resp > 0 ? 'g-day-2' : 'g-day-1'} ${d.isToday ? 'g-day-today' : ''}`} />)}
          </div>
        </Box>
      )}

      <div className="flex justify-center pb-2">
        <button onClick={() => setShowGame(!showGame)} className="text-[13px] g-muted underline underline-offset-4 min-h-[44px] px-3">
          {showGame ? 'Desligar o modo jogo' : 'Ligar o modo jogo'}
        </button>
      </div>
    </div>
  );
}
