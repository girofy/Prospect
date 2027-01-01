// Cliente server-side da Evolution API (instância conectada no celular).
// Variáveis: EVOLUTION_URL, EVOLUTION_API_KEY, EVOLUTION_INSTANCE

import { db } from './db';

export interface EvolutionCfg {
  url: string;
  apiKey: string;
  instance: string;
}

export function getEvolutionCfg(): EvolutionCfg | null {
  const url = (process.env.EVOLUTION_URL || '').trim().replace(/\/+$/, '');
  const apiKey = (process.env.EVOLUTION_API_KEY || '').trim();
  const instance = (process.env.EVOLUTION_INSTANCE || 'prospectfy').trim();
  if (!url || !apiKey) return null;
  return { url, apiKey, instance };
}

export async function sendEvolutionText(
  phone: string,
  text: string,
  delayMs = 3000,
  instance?: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const cfg = getEvolutionCfg();
  if (!cfg) {
    return { success: false, error: 'EVOLUTION_URL / EVOLUTION_API_KEY não configurados' };
  }

  try {
    // Trava única: quem pediu para sair não recebe por NENHUM caminho (IA, retomada, campanha, comando do dono).
    // Se o banco não responder, não envia.
    const contato = await db.getContactByPhone(phone.split('@')[0]);
    if (contato?.optOutDetected) return { success: false, error: 'Este contato pediu para não receber mensagens.' };

    const res = await fetch(`${cfg.url}/message/sendText/${encodeURIComponent(instance || cfg.instance)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
      body: JSON.stringify({ number: phone, text, delay: delayMs, linkPreview: false }),
    });
    const data: any = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { success: false, error: data?.message || data?.error || `HTTP ${res.status}` };
    }
    return { success: true, messageId: data?.key?.id };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha de rede na Evolution' };
  }
}

// Estado real da conexão do WhatsApp na Evolution ('open' = conectado). Nunca lança erro.
export async function getEvolutionState(instance?: string): Promise<'open' | 'connecting' | 'close' | 'unknown'> {
  const cfg = getEvolutionCfg();
  if (!cfg) return 'unknown';
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 5000);
    const res = await fetch(`${cfg.url}/instance/connectionState/${encodeURIComponent(instance || cfg.instance)}`, { headers: { apikey: cfg.apiKey }, signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return 'unknown';
    const j: any = await res.json();
    const st = j?.instance?.state;
    return st === 'open' || st === 'connecting' || st === 'close' ? st : 'unknown';
  } catch {
    return 'unknown';
  }
}

// Baixa a mídia (imagem/áudio) de uma mensagem recebida, em base64.
// Endpoint: POST /chat/getBase64FromMediaMessage/{instance} (Evolution v2).
export async function fetchEvolutionMedia(
  messageKey: { id: string; remoteJid: string; fromMe: boolean },
  message: any,
  instance?: string
): Promise<{ mimeType: string; data: string } | null> {
  const cfg = getEvolutionCfg();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/chat/getBase64FromMediaMessage/${encodeURIComponent(instance || cfg.instance)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
      body: JSON.stringify({ message: { key: messageKey, message }, convertToMp4: false }),
    });
    if (!res.ok) return null;
    const json: any = await res.json().catch(() => null);
    if (!json?.base64) return null;
    const mimeType = String(json.mimetype || '').split(';')[0] || (message?.audioMessage ? 'audio/ogg' : 'image/jpeg');
    // Remove prefixo data: se vier
    const data = String(json.base64).replace(/^data:[^;]+;base64,/, '');
    return { mimeType, data };
  } catch {
    return null;
  }
}

// Pedido de saída (LGPD). Frases claras valem em qualquer lugar; as curtas ("não quero", "sem interesse", "parar")
// só valem quando são a mensagem inteira, para "não tenho interesse em app, quero site" não bloquear um lead bom.
const SAIDA_CLARA = /(n[ãa]o (quero|desejo) (mais )?(receber|contato|mensage)|par[ea] de (me )?(mandar|enviar|chamar)|remov[ea] (o )?(meu )?(contato|n[úu]mero)|remover (meu )?contato|tir(a|e|ar) (me|meu (contato|n[úu]mero)) da lista|me (tira|tire|remove|remova) (da[íi]|daqui|da lista)|n[ãa]o me (mande|envie|chame|mandem|enviem)|denunciar|desinscrever|nunca mais (me )?(mand|envi|cham))/i;
const SAIDA_CURTA = /^\s*((oi|ol[áa]|bom dia|boa tarde|boa noite)[\s,.!]+)?(n[ãa]o,?\s+)?(n[ãa]o quero( mais)?|n[ãa]o tenho( nenhum)? interesse|sem interesse|n[ãa]o,? obrigad[oa]|parar|pare|stop|sair|cancelar)([\s,.!]+(por favor|pf|obrigad[oa]|no momento|agora|n[ãa]o))*[\s,.!]*$/i;
export const OPT_OUT_REGEX = { test: (t: string) => SAIDA_CLARA.test(t) || SAIDA_CURTA.test(t) };

// Já existe qualquer mensagem com esse número no WhatsApp conectado? Cobre conversas que o banco não conhece.
// Confere o número com e sem o 9 do celular. Lança erro se a Evolution não responder (quem chama NÃO envia).
export async function evolutionHasHistory(phone: string): Promise<boolean> {
  const cfg = getEvolutionCfg();
  if (!cfg) throw new Error('Evolution não configurada');
  const digits = phone.replace(/\D/g, '');
  const variants = new Set([digits]);
  if (/^55\d{2}9\d{8}$/.test(digits)) variants.add(digits.slice(0, 4) + digits.slice(5)); // sem o 9
  for (const v of variants) {
    const res = await fetch(`${cfg.url}/chat/findMessages/${encodeURIComponent(cfg.instance)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
      body: JSON.stringify({ where: { key: { remoteJid: `${v}@s.whatsapp.net` } }, page: 1 }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`findMessages HTTP ${res.status}`);
    const j: any = await res.json().catch(() => null);
    const total = Number(j?.messages?.total ?? (j?.messages?.records || []).length ?? 0);
    if (total > 0) return true;
  }
  return false;
}
