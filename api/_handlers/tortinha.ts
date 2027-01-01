// Painel do Jarvis da Tortinha (rota protegida pelo login do painel).
import { definirModo, enviarComoDono, assumir, simular, numeros, loja, ajustar, mudarPedido, marcarVisto, mapa, prazo, appUrl, INSTANCIA } from '../lib/tortinha';
import { getEvolutionCfg, getEvolutionState } from '../lib/evolution';
import { pushOwner, CANAL_TORTINHA } from '../lib/alert';
import { mesmoChip, CHIP_TORTINHA } from '../lib/chips';

async function evo(caminho: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; j: any }> {
  const cfg = getEvolutionCfg();
  if (!cfg) throw new Error('Evolution não configurada no servidor.');
  const r = await fetch(`${cfg.url}${caminho}`, {
    method, headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60_000),
  });
  return { ok: r.ok, status: r.status, j: await r.json().catch(() => ({})) };
}

// Cria a instância do WhatsApp do anúncio (separada da Girofy) e devolve o código de 8 letras para digitar no celular.
async function conectar(numero: string): Promise<string> {
  const token = process.env.EVOLUTION_WEBHOOK_TOKEN;
  if (!appUrl() || !token) throw new Error('Falta o endereço do app ou o token do webhook no servidor.');
  const inst = encodeURIComponent(INSTANCIA);
  const webhook = { enabled: true, url: `${appUrl()}/api/evolution/webhook?token=${encodeURIComponent(token)}`, byEvents: false, base64: false, events: ['MESSAGES_UPSERT'] };
  // Se já existir, a Evolution recusa e seguimos com a que está lá.
  await evo('/instance/create', 'POST', { instanceName: INSTANCIA, integration: 'WHATSAPP-BAILEYS', qrcode: false, number: numero, groupsIgnore: true, rejectCall: false, alwaysOnline: false, readMessages: false, readStatus: false, syncFullHistory: false });
  const w = await evo(`/webhook/set/${inst}`, 'POST', { webhook });
  if (!w.ok) throw new Error(`A Evolution recusou o webhook (${w.status}).`);
  const c = await evo(`/instance/connect/${inst}?number=${numero}`, 'GET');
  const codigo = c.j?.pairingCode;
  if (!codigo) throw new Error('A Evolution não devolveu o código. Espera 1 minuto e tenta de novo.');
  return String(codigo);
}

export default async function handler(req: any, res: any) {
  try {
    if (req.method === 'GET') {
      const aba = new URL(req.url || '/', 'http://x').searchParams.get('aba');
      const semana = new Date(Date.now() - 8 * 86400_000).toISOString();
      if (aba === 'conversas') return res.status(200).json({ conversas: await loja.conversasRecentes(semana) });
      if (aba === 'numeros') return res.status(200).json(numeros(await loja.pedidosDesde(semana), await loja.conversasRecentes(semana, 500), Date.now()));
      if (aba === 'agente') {
        const cs = await loja.conversasRecentes(new Date(Date.now() - 30 * 86400_000).toISOString(), 300);
        const duvidas = [...new Set(cs.flatMap(c => c.falas.filter(f => f.duvida).map(f => f.texto)))].slice(0, 20);
        const cfg = await loja.config();
        return res.status(200).json({ treino: cfg.treino || '', preco: cfg.preco, pix: cfg.pix || '', pixNome: cfg.pixNome || '', troca: cfg.troca || { min: 0, desconto: 0 }, duvidas });
      }
      const hoje = new Date(Date.now() - 18 * 3600_000).toISOString();
      const [config, recentes, abertos, zap] = await Promise.all([loja.config(), loja.pedidosDesde(hoje), loja.pedidosAbertos(), getEvolutionState(INSTANCIA)]);
      const ids = new Set(abertos.map(p => p.id));
      const pedidos = [...abertos, ...recentes.filter(p => !ids.has(p.id))].map(p => ({ ...p, mapa: mapa(p) }));
      const vendidos = recentes.filter(p => p.status !== 'cancelado');
      return res.status(200).json({
        config, pedidos, zap, canal: CANAL_TORTINHA, prazo: prazo(abertos, Date.now()),
        vendidas: vendidos.reduce((s, p) => s + p.qtd, 0), total: vendidos.reduce((s, p) => s + p.total, 0),
      });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    switch (b.acao) {
      case 'ligado': return res.status(200).json(await ajustar({ ligado: b.valor === true }));
      case 'estoque': {
        const n = Math.floor(Number(b.valor));
        if (!(n >= 0 && n <= 500)) return res.status(400).json({ error: 'Quantidade inválida.' });
        return res.status(200).json(await ajustar({ estoque: n }));
      }
      case 'treino': {
        const preco = Number(b.preco);
        if (!(preco >= 1 && preco <= 500)) return res.status(400).json({ error: 'Preço inválido.' });
        const min = Math.floor(Number(b.trocaMin) || 0), desconto = Math.floor(Number(b.trocaDesconto) || 0);
        if (min > 0 && desconto >= min * preco) return res.status(400).json({ error: 'O desconto tá maior que o pedido.' });
        await ajustar({ treino: String(b.treino || '').slice(0, 2000), preco, pix: String(b.pix || '').trim().slice(0, 80), pixNome: String(b.pixNome || '').trim().slice(0, 60), troca: min > 0 && desconto > 0 ? { min, desconto } : null });
        return res.status(200).json({ ok: true });
      }
      case 'simular': {
        const t = String(b.texto || '').trim();
        return t ? res.status(200).json({ resposta: await simular(t) }) : res.status(400).json({ error: 'Escreve uma pergunta.' });
      }
      case 'modo': {
        const bruto = String(b.id || ''), id = bruto.endsWith('@lid') ? bruto : bruto.replace(/\D/g, '').replace(/^(?=\d{10,11}$)/, '55');
        if (!id.endsWith('@lid') && !/^55\d{10,11}$/.test(id)) return res.status(400).json({ error: 'Número inválido. Usa DDD + número.' });
        if (!['auto', 'sugerir', 'off'].includes(b.modo)) return res.status(400).json({ error: 'Opção inválida.' });
        await definirModo(id, b.modo);
        return res.status(200).json({ ok: true });
      }
      case 'enviar': {
        const t = String(b.texto || '').trim().slice(0, 1000);
        if (!t) return res.status(400).json({ error: 'A mensagem tá vazia.' });
        return (await enviarComoDono(String(b.id || ''), t)) ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Conversa não encontrada.' });
      }
      case 'assumir': {
        const c = await assumir(String(b.id || ''), b.valor === true);
        return c ? res.status(200).json({ ok: true }) : res.status(404).json({ error: 'Conversa não encontrada.' });
      }
      case 'visto': await marcarVisto(); return res.status(200).json({ ok: true });
      case 'pedido': {
        if (!['saiu', 'entregue', 'cancelado'].includes(b.status)) return res.status(400).json({ error: 'Status inválido.' });
        const p = await mudarPedido(String(b.id || ''), b.status, String(b.em || ''));
        return p ? res.status(200).json(p) : res.status(404).json({ error: 'Pedido não encontrado.' });
      }
      case 'conectar': {
        const n = String(b.numero || '').replace(/\D/g, '');
        if (!/^55\d{10,11}$/.test(n)) return res.status(400).json({ error: 'Número inválido. Use 55 + DDD + número.' });
        if (!mesmoChip(n, CHIP_TORTINHA)) return res.status(409).json({ error: 'Este painel só aceita o número do anúncio da tortinha.' });
        return res.status(200).json({ codigo: await conectar(n) });
      }
      case 'testar-alarme':
        return res.status(200).json({ ok: await pushOwner('TESTE: pedido novo', 'Se tocou alto, o alarme está pronto.', true, { max: true, canal: CANAL_TORTINHA }) });
      default: return res.status(400).json({ error: 'Ação inválida.' });
    }
  } catch (err: any) {
    console.error('[Tortinha painel]', String(err?.message || err).slice(0, 300));
    return res.status(500).json({ error: String(err?.message || 'Erro').slice(0, 200) });
  }
}
