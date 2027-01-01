// Cada painel é amarrado a UM chip: as conversas que aparecem e são respondidas ali são só daquele número.
// Trocar o número de um negócio = mudar a variável, nunca conectar outro chip por cima.
export const CHIP_GIROFY = (process.env.GIROFY_PHONE || '557488126578').replace(/\D/g, '');
export const CHIP_TORTINHA = (process.env.TORTINHA_PHONE || '557481017188').replace(/\D/g, '');

// Compara DDD + últimos 8 dígitos, porque o WhatsApp registra alguns números sem o 9.
const chave = (n: string) => { const d = n.split('@')[0].split(':')[0].replace(/\D/g, ''); return d.slice(0, 4) + d.slice(-8); };
export const mesmoChip = (a: string, b: string) => chave(a) === chave(b);

// A Evolution diz em "sender" qual chip está conectado. Chip errado (ex.: QR lido com outro celular): nada entra.
export function chipErrado(sender: unknown, esperado: string): boolean {
  const s = String(sender || '');
  return /^\d{10,15}(:\d+)?@s\.whatsapp\.net$/.test(s) && !mesmoChip(s, esperado);
}
