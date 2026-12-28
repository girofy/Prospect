import type { Contact } from '../App';

// O Caçador: lê os fatos já anotados no lead e diz se dá para montar uma prévia. Só regra, zero IA.
export interface Fatos { categoria?: string; nota?: number; avaliacoes?: number; fotos?: number; endereco?: string; semSite: boolean }
export type Veredito = 'pronto' | 'falta' | 'sem';

const num = (m: RegExpMatchArray | null) => (m ? Number(m[1].replace(',', '.')) : undefined);
const txt = (m: RegExpMatchArray | null) => m?.[1].trim().replace(/[.;]$/, '') || undefined;

export function lerFatos(c: Contact): Fatos {
  const n = c.notes || '';
  return {
    categoria: txt(n.match(/Categoria:\s*(.+?)(?=\.\s|$)/i)) || txt(n.match(/^[^,|]+-BA,\s*(.+?)(?=\.\s|$)/i)) || c.niche || undefined,
    nota: num(n.match(/\bNota:?\s*([0-5](?:[.,]\d)?)/i)),
    avaliacoes: num(n.match(/Avalia[cç][oõ]es:\s*(\d+)/i)) ?? num(n.match(/(\d+)\s*avalia/i)),
    fotos: num(n.match(/Fotos(?:_no_Maps)?:\s*(\d+)/i)) ?? num(n.match(/(\d+)\s*fotos/i)),
    endereco: txt(n.match(/Endere[cç]o:\s*(.+?)(?=\.\s+[A-ZÀ-Ú][\wÀ-ú_]*[: ]|\.?$)/i)),
    semSite: /sem site/i.test(n),
  };
}

export function avaliar(c: Contact): { fatos: Fatos; veredito: Veredito; faltando: string[] } {
  const fatos = lerFatos(c);
  const faltando: string[] = [];
  if ((fatos.fotos ?? 0) < 5) faltando.push('fotos');
  if (!fatos.categoria) faltando.push('ramo');
  if (!fatos.endereco) faltando.push('endereço');
  const sabeAlgo = fatos.fotos !== undefined || fatos.avaliacoes !== undefined || !!fatos.endereco;
  return { fatos, veredito: !faltando.length ? 'pronto' : sabeAlgo ? 'falta' : 'sem', faltando };
}
