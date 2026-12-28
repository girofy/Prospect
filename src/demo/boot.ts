// Modo demonstração (VITE_DEMO=1): o painel roda sozinho no navegador, com dados FICTÍCIOS.
// Não existe servidor nem banco por trás. Nunca é incluído no build normal.
const DEMO = import.meta.env.VITE_DEMO;

if (DEMO) {
  const now = Date.now();
  const iso = (minAgo: number) => new Date(now - minAgo * 60_000).toISOString();
  const mk = (i: number, name: string, company: string, niche: string, status: string, minAgo: number, unread = 0, agent = 'ai_active') => ({
    id: `d${i}`, phone: `55749999${String(1000 + i)}`, name, company, niche, role: 'decisor', status, agentState: agent,
    optOutDetected: false, lastInteractionAt: iso(minAgo), unreadCount: unread, createdAt: iso(60 * 24 * 12),
  });
  const contacts = [
    mk(1, 'Marina Torres', 'Studio Marina Nails', 'beleza', 'aguardando_humano', 9, 2, 'human_takeover'),
    mk(2, 'Diego Cavalcante', 'Cavalcante Odontologia', 'saúde', 'aguardando_humano', 48, 1, 'human_takeover'),
    mk(3, 'Patrícia Nunes', 'Clínica Nunes', 'saúde', 'em_conversa', 120),
    mk(4, 'Roberto Alves', 'Auto Peças Alves', 'automotivo', 'em_conversa', 300),
    mk(5, 'Camila Dias', 'Espaço Camila Beleza', 'beleza', 'reuniao_marcada', 700),
    mk(6, 'Fernando Lopes', 'Lopes Advocacia', 'jurídico', 'qualificado', 1500),
    mk(7, 'Luciana Prado', 'Prado Festas e Eventos', 'eventos', 'em_conversa', 60 * 26),
    mk(8, 'Heitor Moura', 'Moura Barbearia', 'beleza', 'novo', 60 * 30),
    mk(9, 'Sônia Barros', 'Barros Pet Shop', 'pet', 'novo', 60 * 31),
    mk(10, 'Caio Ribeiro', 'Ribeiro Academia', 'fitness', 'esfriou', 60 * 24 * 6),
    mk(11, 'Aline Freitas', 'Freitas Confeitaria', 'alimentação', 'em_conversa', 60 * 5),
    mk(12, 'Bruno Sampaio', 'Sampaio Elétrica', 'serviços', 'novo', 60 * 40),
  ];
  // Fatos fictícios, no mesmo formato que o Escritório lê.
  contacts.forEach((c, i) => { if (i % 4 !== 3) Object.assign(c, { notes: `Categoria: ${c.niche}. Nota: 4.9. Avaliacoes: ${18 + i}. Fotos_no_Maps: ${i % 4 === 2 ? 2 : 8 + i}. Endereco: Rua Exemplo, ${100 + i}. Sinal_de_venda: sem site.` }); });
  const convo = (phone: string) => {
    const c = contacts.find(x => x.phone === phone) || contacts[0];
    const t = (m: number) => iso(m);
    return [
      { id: 'm1', contactPhone: phone, from: 'bot', text: 'Bom dia!', type: 'text', timestamp: t(240), status: 'read' },
      { id: 'm2', contactPhone: phone, from: 'lead', text: 'Bom dia, tudo bem?', type: 'text', timestamp: t(235) },
      { id: 'm3', contactPhone: phone, from: 'bot', text: `Procurei o site da ${c.company} no Google e não achei. É você quem decide essa parte?`, type: 'text', timestamp: t(230), status: 'read' },
      { id: 'm4', contactPhone: phone, from: 'lead', text: 'Sou eu sim. Mas não tenho site, só o Instagram.', type: 'text', timestamp: t(20) },
      { id: 'm5', contactPhone: phone, from: 'bot', text: 'Entendi. Quem pesquisa e não acha vai para o próximo da lista. Posso te mostrar como ficaria o seu.', type: 'text', timestamp: t(12), status: 'delivered' },
    ];
  };
  const days = Array.from({ length: 35 }, (_, i) => {
    const d = new Date(now - (34 - i) * 86_400_000);
    const ab = i % 7 === 3 ? 0 : 18 + ((i * 7) % 24);
    return { dia: new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bahia' }).format(d), enviadas: ab * 2, respostas: ab ? (i * 3) % 6 : 0, abordagens: ab };
  });
  const metrics = {
    agente: { whatsapp: 'open', ia_usadas_hoje: 74, ia_limite: 200, modelos_pausados: [], enviados_hoje: 27, teto_diario: 40, na_fila: 80, dentro_da_janela: true },
    resumo: { contatos: 343, conversas_iniciadas: 312, conversas_com_resposta: 69, taxa_de_resposta: 22, iniciadas_pelo_agente: 290, respostas_ao_agente: 63, taxa_do_agente: 22, iniciadas_manualmente: 22, mediana_minutos_ate_resposta: 18, audios_recebidos: 6, imagens_recebidas: 4, opt_outs: 5, mensagens_totais: 1840, conversas_com_troca: 69 },
    status: { novo: 80, em_conversa: 229, aguardando_humano: 2, qualificado: 4, reuniao_marcada: 3, esfriou: 22, bloqueado: 3 },
    porHora: [0, 0, 0, 0, 0, 0, 1, 4, 9, 12, 8, 6, 5, 7, 9, 6, 3, 1, 0, 0, 0, 0, 0, 0],
    porDia: days, vitorias: [], vitorias_total: 69, aguardando_voce: 2,
  };
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
  const route = (url: URL, method: string): unknown => {
    const p = url.pathname;
    if (p === '/api/login') return method === 'POST' ? { token: 'demo' } : { ok: true };
    if (p === '/api/contacts') return contacts;
    if (p === '/api/messages') return convo(url.searchParams.get('phone') || contacts[0].phone);
    if (p === '/api/metrics') return metrics;
    if (p === '/api/prospector') return { enabled: true, paused: false, inWindow: true, sentToday: 27, dailyCap: 40, queue: 80 };
    if (p === '/api/whatsapp-status') return { status: 'open', connected: true, state: 'open' };
    if (p === '/api/pairing') return { activeGateway: 'direct_pairing', status: 'connected', phoneNumber: '5574999990000', pairingCode: '', connectedAt: iso(60 * 24) };
    if (p === '/api/campaigns') {
      const camp = { id: 'c1', name: 'Salões e barbearias de Juazeiro', mission: 'Gerar uma conversa natural e levar à prévia do site.', objective: 'Conseguir um sim para ver a prévia', status: 'ativa', dailyCap: 40, endHour: 18, startHour: 8, minGapS: 240, maxGapS: 540, total: 80, naFila: 80, funil: { enviadas: 312, responderam: 69, conversa: 41, interesse: 6, fechou: 3 } };
      const id = url.searchParams.get('id');
      if (id) return { campaign: { ...camp, phones: contacts.map(c => c.phone) }, contatos: contacts.map(c => ({ phone: c.phone, empresa: c.company, estado: c.status === 'novo' ? 'na fila' : c.status === 'reuniao_marcada' ? 'fechou' : c.status === 'aguardando_humano' ? 'interesse' : 'conversando', ultima: 'Bom dia!', quando: iso(90) })) };
      return { campaigns: [camp] };
    }
    if (p === '/api/knowledge') return { docs: [{ id: 1, title: 'Treinamento do agente', content: 'Exemplo de documento de treinamento (fictício).', active: true, created_at: iso(60 * 24 * 7) }, { id: 2, title: 'Método de conversa no WhatsApp', content: 'Exemplo de documento (fictício).', active: true, created_at: iso(60 * 24 * 2) }], totalChars: 27100 };
    if (p === '/api/learnings') return { learnings: [], byOutcome: {} };
    if (p === '/api/followups') return { candidatos: [], sem_numero: 0 };
    if (p === '/api/config') return { geminiConfigured: true, metaConfigured: false, autoReplyEnabled: true, geminiModel: 'gemini-3.6-flash', aiChain: [{ provider: 'gemini', model: 'gemini-3.6-flash' }, { provider: 'groq', model: 'llama-3.3-70b-versatile' }], groqApiKeyMasked: '••••••••',  geminiApiKeyMasked: '••••••••', metaAccessTokenMasked: '', metaAppSecretMasked: '', metaPhoneNumberId: '', authorizedBusinessNumber: '', appId: '', businessId: '', webhookVerifyToken: '' };
    return [];
  };
  const realFetch = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, 'http://demo.local');
    if (url.pathname.startsWith('/api')) return Promise.resolve(json(route(url, (init?.method || 'GET').toUpperCase())));
    return realFetch(input as RequestInfo, init);
  }) as typeof window.fetch;

  window.addEventListener('DOMContentLoaded', () => {
    const tag = document.createElement('div');
    tag.textContent = 'DEMONSTRAÇÃO · dados fictícios';
    tag.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:76px;z-index:99;font:600 11px -apple-system,Inter,sans-serif;padding:4px 10px;border-radius:12px;background:rgba(255,149,0,.16);color:#B25E00;pointer-events:none';
    document.body.appendChild(tag);
  });
}
export {};
