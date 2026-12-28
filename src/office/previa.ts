import type { Contact } from '../App';
import type { Fatos } from './score';

// Rascunho de prévia: monta sozinho com os fatos anotados no lead e uma arte de modelo. Não inventa texto sobre o negócio.
const esc = (s: string) => s.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
// Capa desenhada na hora: a cor muda conforme o ramo. Sem foto de ninguém e sem custo.
function arte(ramo: string) {
  const h = [...ramo].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 360, 7);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice"><rect width="800" height="600" fill="hsl(${h},45%,18%)"/><circle cx="640" cy="120" r="260" fill="hsl(${h},60%,34%)"/><circle cx="120" cy="80" r="150" fill="hsl(${(h + 40) % 360},55%,28%)"/><path d="M0 430Q220 330 430 420T800 390V600H0Z" fill="hsl(${h},50%,12%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export async function montarPrevia(c: Contact, f: Fatos): Promise<string> {
  const nome = esc(c.company || c.name);
  const zap = `https://wa.me/${c.phone.replace(/\D/g, '')}`;
  const capa = arte(f.categoria || c.company || c.name);
  const nota = f.nota && f.avaliacoes ? `<p class="nota">★ ${String(f.nota).replace('.', ',')} em ${f.avaliacoes} avaliações no Google</p>` : '';
  const botao = `<a class="zap" href="${zap}">Chamar no WhatsApp</a>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${nome} (prévia)</title><style>
*{box-sizing:border-box;margin:0}body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#F7F6F2;color:#111214;line-height:1.5}
header{min-height:70vh;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:32px 24px;background:url("${capa}") center/cover;color:#fff}
h1{font-size:clamp(32px,8vw,56px);line-height:1.05;letter-spacing:-.02em}.nota{font-weight:600}
.zap{align-self:flex-start;background:linear-gradient(135deg,#0F27B8,#1F4EEB,#4F8CFF);color:#fff;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:99px}
section{max-width:900px;margin:auto;padding:40px 24px}h2{margin-bottom:16px}
footer{text-align:center;padding:24px;opacity:.6;font-size:13px}</style></head><body>
<header>${f.categoria ? `<p>${esc(f.categoria)}</p>` : ''}<h1>${nome}</h1>${nota}${botao}</header>
${f.endereco ? `<section><h2>Onde estamos</h2><p>${esc(f.endereco)}</p><p><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.company} ${f.endereco}`)}">Ver no mapa</a></p></section>` : ''}
<section>${botao}</section><footer>Prévia feita pela Girofy</footer></body></html>`;
}

export function baixar(html: string, empresa: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  a.download = `previa-${empresa.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lead'}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
