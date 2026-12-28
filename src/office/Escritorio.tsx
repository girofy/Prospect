import { useMemo, useState } from 'react';
import type { Contact } from '../App';
import { avaliar, type Veredito } from './score';
import { montarPrevia, baixar } from './previa';
import OfficeSvg from './OfficeSvg';

const ROTULO: Record<Veredito, string> = { pronto: 'Pronto para prévia', falta: 'Falta material', sem: 'Sem pesquisa' };

export default function Escritorio({ contacts, onOpen, semWhatsapp }: { contacts: Contact[]; onOpen: (phone: string) => void; semWhatsapp: boolean }) {
  const [adiados, setAdiados] = useState<string[]>([]);
  const [filtro, setFiltro] = useState<Veredito>('pronto');
  const [quantos, setQuantos] = useState(10);
  const [reais, setReais] = useState(100);
  const [caminho, setCaminho] = useState(1);

  const ativos = useMemo(() => contacts.filter(c => !c.optOutDetected && c.status !== 'bloqueado'), [contacts]);
  const avaliados = useMemo(() => ativos.map(c => ({ c, ...avaliar(c) })).sort((a, b) => (b.fatos.fotos ?? 0) - (a.fatos.fotos ?? 0)), [ativos]);
  const lista = avaliados.filter(a => a.veredito === filtro);
  const pedidos = ativos.filter(c => c.status === 'aguardando_humano' && !adiados.includes(c.phone)).sort((a, b) => b.lastInteractionAt.localeCompare(a.lastInteractionAt));
  const pedido = pedidos[0];
  const conta = (v: Veredito) => avaliados.filter(a => a.veredito === v).length;
  const posto = (l: Contact[]) => ({ valor: l.length, nomes: l.slice(0, 8).map(c => c.company || c.name) });
  const status = (s: string[]) => posto(ativos.filter(c => s.includes(c.status)));
  const prontos = posto(avaliados.filter(a => a.veredito === 'pronto').map(a => a.c));

  // Estimativas de dezembro/2026, voz + linha para celular, dólar a R$ 5,50.
  const CAMINHOS = [{ nome: 'Pronto (ElevenLabs ou Retell)', de: 0.8, ate: 1.2 }, { nome: 'Construído (Gemini)', de: 0.5, ate: 0.5 }];
  const { de, ate } = CAMINHOS[caminho];
  const min = de === ate ? `${Math.round(reais / de)}` : `${Math.round(reais / ate)} a ${Math.round(reais / de)}`;
  const conversas = de === ate ? `${Math.floor(reais / de / 1.5)}` : `${Math.floor(reais / ate / 1.5)} a ${Math.floor(reais / de / 1.5)}`;

  return (
    <div className="space-y-4 max-w-4xl mx-auto w-full">
      {semWhatsapp && <p role="alert" className="g-card p-4 text-[14px] font-medium g-ink" style={{ borderColor: '#EF4444' }}>WhatsApp desconectado. Nada entra nem sai até parear de novo em Ajustes.</p>}
      {pedido && (
        <section className="g-card p-4 flex flex-wrap items-center gap-3 justify-between" style={{ borderColor: '#F59E0B' }}>
          <p className="text-[14px] g-ink"><b>{pedido.company || pedido.name}</b> está esperando você.{pedidos.length > 1 && <span className="g-muted"> Mais {pedidos.length - 1} na fila.</span>}</p>
          <div className="flex gap-2">
            <button onClick={() => onOpen(pedido.phone)} className="min-h-[40px] px-4 rounded-full text-[13px] font-semibold g-nav-on">Abrir conversa</button>
            <button onClick={() => setAdiados([...adiados, pedido.phone])} className="min-h-[40px] px-4 rounded-full text-[13px] g-surface g-muted">Depois</button>
          </div>
        </section>
      )}
      <section className="g-card p-3 sm:p-5 overflow-hidden">
        <OfficeSvg cacador={prontos} abordagem={status(['novo'])} retorno={status(['esfriou'])} previa={prontos} voce={status(['aguardando_humano', 'qualificado', 'reuniao_marcada'])} pedido={pedido ? pedido.company || pedido.name : undefined} semWhatsapp={semWhatsapp} />
        <p className="text-[12px] g-muted mt-2">Os números saem dos seus {ativos.length} leads. Andar e tomar café é animação: nada aqui envia mensagem sozinho. No celular, arraste o desenho para os lados.</p>
      </section>

      <section className="g-card p-4 sm:p-5">
        <h2 className="text-[17px] font-semibold g-ink">Caçador</h2>
        <p className="text-[13px] g-muted mb-3">Só passa quem tem 5 fotos ou mais, ramo e endereço anotados. Buscar empresas novas no mapa ainda não está ligado.</p>
        <div className="flex gap-2 flex-wrap mb-3">
          {(Object.keys(ROTULO) as Veredito[]).map(v => (
            <button key={v} onClick={() => { setFiltro(v); setQuantos(10); }} aria-pressed={filtro === v} className={`min-h-[40px] px-3.5 rounded-full text-[13px] font-medium ${filtro === v ? 'g-nav-on' : 'g-muted g-surface'}`}>{ROTULO[v]} · {conta(v)}</button>
          ))}
        </div>
        {!lista.length && <p className="text-[14px] g-muted py-4">Nenhum lead nesta situação.</p>}
        <ul className="divide-y divide-[var(--g-line)]">
          {lista.slice(0, quantos).map(({ c, fatos, faltando }) => (
            <li key={c.phone} className="py-3 flex flex-wrap items-center gap-2 justify-between">
              <div className="min-w-0">
                <p className="text-[15px] font-medium g-ink truncate">{c.company || c.name}</p>
                <p className="text-[12px] g-muted">{[fatos.categoria, fatos.fotos !== undefined && `${fatos.fotos} fotos`, fatos.avaliacoes !== undefined && `${fatos.avaliacoes} avaliações`, fatos.semSite && 'sem site'].filter(Boolean).join(' · ') || 'Nada anotado'}</p>
                {filtro === 'falta' && <p className="text-[12px] g-muted">Falta: {faltando.join(', ')}</p>}
              </div>
              <div className="flex gap-2">
                <button onClick={() => onOpen(c.phone)} className="min-h-[40px] px-3 rounded-full text-[13px] g-surface g-ink">Abrir conversa</button>
                <label className="min-h-[40px] px-3 rounded-full text-[13px] font-semibold g-nav-on inline-flex items-center cursor-pointer focus-within:ring-2">
                  Criar prévia
                  <input type="file" accept="image/*" multiple className="sr-only" onChange={async e => {
                    const arquivos = Array.from((e.target.files ?? []) as ArrayLike<File>); e.target.value = '';
                    if (arquivos.length) baixar(await montarPrevia(c, fatos, arquivos), c.company || c.name);
                  }} />
                </label>
              </div>
            </li>
          ))}
        </ul>
        {lista.length > quantos && <button onClick={() => setQuantos(quantos + 20)} className="mt-2 min-h-[40px] text-[13px] g-muted">Mostrar mais ({lista.length - quantos})</button>}
        <p className="text-[12px] g-muted mt-2">“Criar prévia” pede as fotos (a primeira vira capa) e baixa o site pronto, sem gastar IA. Publicar no seu domínio é a próxima etapa.</p>
      </section>

      <section className="g-card p-4 sm:p-5">
        <h2 className="text-[17px] font-semibold g-ink">Voz</h2>
        <p className="text-[13px] g-muted mb-3">O robô ainda não liga. Faça o roteiro abaixo você mesmo em 20 empresas antes de pagar.</p>
        <div className="flex flex-wrap gap-3 items-end">
          <label className="text-[12px] g-muted">Quanto quer gastar (R$)<input type="number" min={0} value={reais} onChange={e => setReais(Math.max(0, Number(e.target.value)))} className="block mt-1 w-32 h-11 px-3 rounded-xl g-surface g-ink text-[15px]" /></label>
          <label className="text-[12px] g-muted">Caminho<select value={caminho} onChange={e => setCaminho(Number(e.target.value))} className="block mt-1 h-11 px-3 rounded-xl g-surface g-ink text-[15px]">{CAMINHOS.map((o, i) => <option key={o.nome} value={i}>{o.nome}</option>)}</select></label>
        </div>
        <p className="text-[15px] g-ink mt-3">Dá uns <b>{min} minutos</b>, perto de <b>{conversas} conversas</b> de 1 minuto e meio. Estimativa, sem IOF nem aluguel de número.</p>
        <details className="mt-3">
          <summary className="min-h-[40px] cursor-pointer text-[14px] font-medium g-ink">Roteiro da ligação</summary>
          <ol className="list-decimal pl-5 space-y-2 text-[14px] g-ink">
            <li>“Oi, é da [empresa]? Aqui é o César, da Girofy. Você que cuida da divulgação aí?”</li>
            <li>“Procurei vocês no Google e não achei um site. Quem pesquisa preço ou horário acaba onde?” (pare e escute)</li>
            <li>“Eu monto uma prévia com as fotos de vocês pra você ver como fica. Posso mandar no seu WhatsApp?”</li>
            <li>Se perguntar o preço: “R$ 1.200, metade quando aprovar e metade em 30 dias. Primeiro você vê.”</li>
          </ol>
          <p className="text-[13px] g-muted mt-2">Só use a frase 2 com quem realmente não tem site. Anote: atendeu, ouviu até o fim, quis a prévia.</p>
        </details>
      </section>
    </div>
  );
}
