import { useMemo, useRef, useState } from 'react';
import type { Contact } from '../App';
import type { Fatos } from './score';
import { montarPrevia, baixar } from './previa';

// Prévias prontas: cada lead aprovado pelo Caçador já aparece com o site montado, sem apertar nada.
export default function Previas({ leads }: { leads: { c: Contact; fatos: Fatos }[] }) {
  const [quantos, setQuantos] = useState(6);
  const [aberta, setAberta] = useState<{ nome: string; html: string } | null>(null);
  const janela = useRef<HTMLDialogElement>(null);
  const prontas = useMemo(() => leads.slice(0, quantos).map(({ c, fatos }) => ({ id: c.phone, nome: c.company || c.name, html: montarPrevia(c, fatos) })), [leads, quantos]);

  return (
    <section className="g-card p-4 sm:p-5">
      <h2 className="text-[17px] font-semibold g-ink">Prévias prontas · {leads.length}</h2>
      <p className="text-[13px] g-muted mb-3">Montadas sozinhas assim que o Caçador aprova o lead, sem gastar IA. Ainda não têm link público.</p>
      {!leads.length && <p className="text-[14px] g-muted py-4">Nenhuma ainda. O lead precisa de ramo, endereço e 5 fotos anotadas.</p>}
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {prontas.map(p => (
          <li key={p.id}>
            <button onClick={() => { setAberta(p); janela.current?.showModal(); }} aria-label={`Ver prévia de ${p.nome}`} className="block w-full text-left">
              <span className="block relative overflow-hidden rounded-2xl border border-[var(--g-line)] bg-white" style={{ aspectRatio: '3 / 4', containerType: 'inline-size' }}>
                <iframe title="" aria-hidden="true" tabIndex={-1} loading="lazy" sandbox="" srcDoc={p.html} className="absolute top-0 left-0 border-0 pointer-events-none" style={{ width: 390, height: 520, transformOrigin: '0 0', transform: 'scale(calc(100cqw / 390px))' }} />
              </span>
              <span className="block mt-1.5 text-[13px] font-medium g-ink truncate">{p.nome}</span>
            </button>
          </li>
        ))}
      </ul>
      {leads.length > quantos && <button onClick={() => setQuantos(quantos + 6)} className="mt-3 min-h-[40px] text-[13px] g-muted">Mostrar mais ({leads.length - quantos})</button>}
      <dialog ref={janela} onClose={() => setAberta(null)} aria-label={aberta ? `Prévia de ${aberta.nome}` : 'Prévia'} className="m-auto p-0 w-[min(96vw,480px)] h-[90dvh] max-h-none rounded-2xl overflow-hidden bg-white backdrop:bg-black/60">
        {aberta && (
          <div className="flex flex-col h-full">
            <div className="flex items-center gap-2 p-2 bg-[#111214] text-white">
              <span className="flex-1 min-w-0 truncate px-2 text-[14px] font-medium">{aberta.nome}</span>
              {!import.meta.env.VITE_DEMO && <button onClick={() => baixar(aberta.html, aberta.nome)} className="min-h-[40px] px-3 rounded-full text-[13px]">Baixar</button>}
              <button autoFocus onClick={() => janela.current?.close()} className="min-h-[40px] px-4 rounded-full text-[13px] font-semibold bg-white text-[#111214]">Fechar</button>
            </div>
            <iframe title={`Prévia de ${aberta.nome}`} sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={aberta.html} className="flex-1 w-full border-0" />
          </div>
        )}
      </dialog>
    </section>
  );
}
