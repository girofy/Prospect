import type { Contact } from '../App';
import type { Fatos } from './score';

// Rascunho de prévia: monta sozinho com os fatos anotados no lead e um modelo do ramo. Não inventa texto sobre o negócio.
const esc = (s: string) => s.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
// Modelo por ramo: cor de fundo, cor de destaque e desenho da capa. Tudo código, sem foto de terceiros.
const MODELOS: [RegExp, string, string, string][] = [
  [/\b(barbe|barber|cabel|salao|estetic|beleza|unha|nail|sobrancelh|depila)/, '#2A1620', '#E58FA8', '<circle cx="30" cy="74" r="14"/><circle cx="70" cy="74" r="14"/><path d="M38 62 70 14M62 62 30 14"/>'],
  [/\b(academ|fitness|crossfit|pilates|esport)/, '#10201A', '#7BD88F', '<path d="M34 50h32M26 28v44M16 36v28M74 28v44M84 36v28"/>'],
  [/\b(pets?\b|petshop|veterin)/, '#2B1D10', '#F2B266', '<circle cx="24" cy="44" r="8"/><circle cx="42" cy="26" r="8"/><circle cx="60" cy="26" r="8"/><circle cx="78" cy="44" r="8"/><path d="M51 48c14 0 24 16 20 26s-14 4-20 4-16 6-20-4 6-26 20-26Z"/>'],
  [/\b(odonto|dent(ista|al|ari)|clinic|medic|saude|psic|fisio|neuro|consultorio)/, '#0E2430', '#7CC7E8', '<path d="M50 84S14 62 14 38a18 18 0 0 1 36-6 18 18 0 0 1 36 6c0 24-36 46-36 46ZM30 46h12l6-12 8 22 5-10h10"/>'],
  [/\b(restaur|lanch|pizz|hambur|cafes?\b|cafeteria|padar|confeit|bolos?\b|doce|acai|comida|petisc)/, '#2C1512', '#F4A259', '<path d="M30 14v28a9 9 0 0 1-18 0V14M21 14v72M70 86V14c-14 6-18 24-16 40h16"/>'],
  [/\b(advoc|advog|juridic|contab|imobili|consultoria)/, '#151A2B', '#C9B27C', '<path d="M50 14v70M30 84h40M20 26h60M20 26 8 54h24ZM80 26 68 54h24Z"/>'],
  [/\b(oficin|mecan|autos?\b|automo|autopec|motos?\b|motoc|pneu|carros?\b)/, '#1C1F24', '#F26B4E', '<path d="M12 62V48l10-4 10-18h36l12 18 8 4v14Z"/><circle cx="30" cy="66" r="9"/><circle cx="70" cy="66" r="9"/>'],
];
const PADRAO: [string, string, string] = ['#17191F', '#8FB0FF', '<path d="M14 40 22 16h56l8 24M18 40v44h64V40M14 40h72M42 84V58h16v26"/>'];

export function montarPrevia(c: Contact, f: Fatos): string {
  const nome = esc(c.company || c.name);
  // O ramo anotado manda; o nome da empresa só desempata quando o ramo não diz nada.
  const limpo = (t?: string) => (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const achado = MODELOS.find(m => m[0].test(limpo(f.categoria))) ?? MODELOS.find(m => m[0].test(limpo(c.company)));
  const estrelas = Math.max(0, Math.min(5, Math.floor(f.nota ?? 0)));
  const [fundo, cor, icone] = achado ? [achado[1], achado[2], achado[3]] : PADRAO;
  const zap = `https://wa.me/${c.phone.replace(/\D/g, '')}`;
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.company || c.name} ${f.endereco ?? ''}`)}`;
  const desenho = (cls: string) => `<svg class="${cls}" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icone}</svg>`;
  const link = (href: string, txt: string, cls: string) => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${txt}</a>`;
  const nota = f.nota && f.avaliacoes ? `<section class="nota"><b>${String(f.nota).replace('.', ',')}</b><div><p class="est" aria-hidden="true">${'★'.repeat(estrelas)}${'☆'.repeat(5 - estrelas)}</p><p>${f.avaliacoes} avaliações no Google</p></div></section>` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${nome} (prévia)</title><style>
*{box-sizing:border-box;margin:0}body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#FAF9F6;color:#15161A;line-height:1.5}
header{position:relative;overflow:hidden;min-height:78vh;display:flex;flex-direction:column;justify-content:flex-end;gap:16px;padding:32px 24px 40px;background:${fundo};color:#fff}
.capa{position:absolute;color:${cor};width:min(92vw,520px);right:-12%;top:-4%;opacity:.38}
header>:not(.capa){position:relative}.ramo{color:${cor};font-weight:600}
h1{font-size:clamp(40px,11vw,84px);line-height:1;letter-spacing:-.035em;max-width:12ch;overflow-wrap:break-word}
.b{align-self:flex-start;display:inline-block;background:${cor};color:${fundo};text-decoration:none;font-weight:700;padding:16px 26px;border-radius:14px}
section{max-width:960px;margin:auto;padding:48px 24px 0}h2{font-size:28px;letter-spacing:-.02em;margin-bottom:16px}
.nota{display:flex;align-items:center;gap:18px}.nota b{font-size:64px;line-height:1;letter-spacing:-.04em}.est{color:#C98A00;letter-spacing:2px}
.g{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:130px 130px;gap:10px}.g div{display:grid;place-items:center;text-align:center;background:${fundo};color:${cor};border-radius:16px;font-size:14px;padding:12px}.g div:first-child{grid-row:span 2}.mini{width:72px;margin:0 auto 10px;display:block}
.m{color:inherit;font-weight:600}.fim{margin-top:56px;max-width:none;background:${fundo};color:#fff;padding:48px 24px}.fim h2{max-width:16ch}
footer{text-align:center;padding:24px;color:#5E6068;font-size:13px}</style></head><body>
<header>${desenho('capa')}${f.categoria ? `<p class="ramo">${esc(f.categoria[0].toUpperCase() + f.categoria.slice(1))}</p>` : ''}<h1>${nome}</h1>${link(zap, 'Chamar no WhatsApp', 'b')}</header>
${nota}
<section><h2>Nosso espaço</h2><div class="g"><div><p>${desenho('mini')}Sua foto principal aqui</p></div><div>Sua foto</div><div>Sua foto</div></div></section>
${f.endereco ? `<section><h2>Onde estamos</h2><p>${esc(f.endereco)}</p><p>${link(mapa, 'Ver no mapa', 'm')}</p></section>` : ''}
<section class="fim"><h2>Fale direto com a gente</h2>${link(zap, 'Chamar no WhatsApp', 'b')}</section><footer>Prévia feita pela Girofy</footer></body></html>`;
}

export function baixar(html: string, empresa: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `previa-${empresa.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lead'}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
