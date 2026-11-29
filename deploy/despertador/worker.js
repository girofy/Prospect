// Despertador do Girofy (Cloudflare Worker com cron, grátis).
// Acorda o app e a Evolution no Render a cada 10 min só no expediente (7h às 18h, Bahia).
// Fora disso não chama nada: os dois dormem e a cota grátis de 750 h/mês do Render dá para o mês inteiro.
// Cron (UTC, Bahia = UTC-3): "*/10 10-20 * * *"  → 7h00 a 17h50.
const ALVOS = [
  'https://prospect-1-0q2v.onrender.com/api/prospector',
  'https://evolution-zap.onrender.com/',
];

export default {
  async scheduled(_event, _env, ctx) {
    ctx.waitUntil(Promise.allSettled(ALVOS.map(u => fetch(u, { headers: { 'user-agent': 'girofy-despertador' } }))));
  },
  async fetch() {
    const r = await Promise.allSettled(ALVOS.map(u => fetch(u).then(x => `${x.status} ${u}`)));
    return new Response(r.map(x => (x.status === 'fulfilled' ? x.value : `erro ${x.reason}`)).join('\n'));
  },
};
