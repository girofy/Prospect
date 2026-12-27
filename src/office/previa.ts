import type { Contact } from '../App';
import type { Fatos } from './score';

// Rascunho de prévia: só usa fatos anotados no lead e as fotos que você anexar. Não inventa texto sobre o negócio.
const esc = (s: string) => s.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
const lerFoto = (f: File) => new Promise<string>((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => erro(r.error); r.readAsDataURL(f); });

export async function montarPrevia(c: Contact, f: Fatos, arquivos: File[]): Promise<string> {
  const nome = esc(c.company || c.name);
  const zap = `https://wa.me/${c.phone.replace(/\D/g, '')}`;
  const fotos = await Promise.all(arquivos.slice(0, 8).map(lerFoto));
  const [capa, ...galeria] = fotos;
  const nota = f.nota && f.avaliacoes ? `<p class="nota">★ ${String(f.nota).replace('.', ',')} em ${f.avaliacoes} avaliações no Google</p>` : '';
  const botao = `<a class="zap" href="${zap}">Chamar no WhatsApp</a>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${nome} (prévia)</title><style>
*{box-sizing:border-box;margin:0}body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#F7F6F2;color:#111214;line-height:1.5}
header{min-height:70vh;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:32px 24px;${capa ? `background:linear-gradient(transparent 20%,rgba(17,18,20,.85)),url(${capa}) center/cover;color:#fff` : 'background:#111214;color:#F7F6F2'}}
h1{font-size:clamp(32px,8vw,56px);line-height:1.05;letter-spacing:-.02em}.nota{font-weight:600}
.zap{align-self:flex-start;background:linear-gradient(135deg,#0F27B8,#1F4EEB,#4F8CFF);color:#fff;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:99px}
section{max-width:900px;margin:auto;padding:40px 24px}h2{margin-bottom:16px}
.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}.g img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:18px}
footer{text-align:center;padding:24px;opacity:.6;font-size:13px}</style></head><body>
<header>${f.categoria ? `<p>${esc(f.categoria)}</p>` : ''}<h1>${nome}</h1>${nota}${botao}</header>
${galeria.length ? `<section><h2>Fotos</h2><div class="g">${galeria.map(src => `<img src="${src}" alt="Foto de ${nome}">`).join('')}</div></section>` : ''}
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
