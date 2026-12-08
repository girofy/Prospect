// Expediente do servidor: fora dele, nenhum timer chama a Evolution.
// Motivo: no plano grátis do Render os dois serviços (app e Evolution) dividem 750 horas por mês.
// Se um chama o outro a noite toda, os dois nunca dormem e a cota acaba no dia ~22.
// Com o expediente, eles dormem à noite; mensagem que chegar de madrugada é respondida quando acordarem.
// EXPEDIENTE="7-18" (padrão) ou "24h" para desligar a trava (ex.: em VM própria ou plano pago).

const TZ = 'America/Bahia';

function parse(): { start: number; end: number } | null {
  const raw = (process.env.EXPEDIENTE ?? '7-18').trim().toLowerCase();
  if (raw === '24h' || raw === 'off' || raw === '') return null;
  const m = raw.match(/^(\d{1,2}(?:\.\d+)?)\s*-\s*(\d{1,2}(?:\.\d+)?)$/);
  if (!m) return { start: 7, end: 18 };
  return { start: Number(m[1]), end: Number(m[2]) };
}

function hourNow(): number {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const h = Number(p.find(x => x.type === 'hour')?.value || 0);
  const mi = Number(p.find(x => x.type === 'minute')?.value || 0);
  return h + mi / 60;
}

export function foraDoExpediente(): boolean {
  const e = parse();
  if (!e) return false;
  const h = hourNow();
  return h < e.start || h >= e.end;
}

export function expedienteTexto(): string {
  const e = parse();
  return e ? `${e.start}h às ${e.end}h` : '24 horas';
}

export function expedienteAtivo(): boolean { return parse() !== null; }
