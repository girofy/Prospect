import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loja, mundo, receber, responder, mudarPedido, prazo, problema, mapa, type Config, type Conversa, type Pedido } from '../api/lib/tortinha';

let sabidos = new Set<string>();
let cfg: Config, conv: Map<string, Conversa>, ped: Map<string, Pedido>, vistos: Set<string>, saida: string[], avisos: string[], ia: any[], t: number, n = 0;
const clone = <T,>(x: T): T => structuredClone(x);
Object.assign(loja, {
  config: async () => clone(cfg), gravarConfig: async (c: Config) => { cfg = clone(c); },
  conversa: async (id: string) => clone(conv.get(id) || null), gravarConversa: async (c: Conversa) => { conv.set(c.id, clone(c)); },
  conversasRecentes: async () => [...conv.values()],
  pedidosAbertos: async () => clone([...ped.values()].filter(p => p.status === 'confirmado' || p.status === 'saiu')),
  pedidosDesde: async () => [...ped.values()], pedido: async (id: string) => clone(ped.get(id) || null), gravarPedido: async (p: Pedido) => { ped.set(p.id, clone(p)); },
  conhecido: async (i: string[]) => i.some(x => sabidos.has(x)), marcarConhecido: async (i: string[]) => { i.forEach(x => sabidos.add(x)); },
  primeiraVez: async (id: string) => !vistos.has(id) && !!vistos.add(id),
});
Object.assign(mundo, {
  enviar: async (_: string, x: string) => { saida.push(x); return { success: true }; }, avisar: async (a: string) => { avisos.push(a); return true; },
  ia: async () => { const r = ia.shift(); return r ? JSON.stringify({ qtd: 0, endereco: '', pagamento: '', fechar: false, cancelar: false, chamar_dono: false, ...r }) : null; },
  esperaMs: () => 2_000_000, agora: () => (t += 1000),
});
beforeEach(() => { cfg = { ligado: true, estoque: 7, preco: 10, pix: '' }; sabidos = new Set(); conv = new Map(); ped = new Map(); vistos = new Set(); saida = []; avisos = []; ia = []; t = Date.parse('2027-01-01T11:00:00Z'); });
const A = '5574999990001', B = '5574999990002';
const msg = (f: string, message: any, extra: any = {}) => receber({ key: { id: `m${n++}`, remoteJid: `${f}@s.whatsapp.net`, fromMe: false, ...extra }, pushName: 'Ana', message });
const txt = (f: string, x: string, e?: any) => msg(f, { conversation: x }, e);
const onde = { locationMessage: { degreesLatitude: -9.47, degreesLongitude: -40.82 } };
async function pedir(f: string, q: number) { await txt(f, 'Quero uma tortinha!'); await msg(f, onde); ia.push({ resposta: 'ok', qtd: q, fechar: true }); await responder(f); }

test('amigo e família: ignora e não guarda', async () => {
  await txt(A, 'oi filho, traz pão'); await txt(A, 'faz uma tortinha pra mim'); await txt(A, 'minha mensagem', { fromMe: true });
  await msg(A, { extendedTextMessage: { text: 'olha isso', contextInfo: { externalAdReply: { title: 'link qualquer' } } } });
  assert.equal(conv.size, 0); assert.equal(vistos.size, 0);
});
test('anúncio com texto livre é atendido', async () => {
  await msg(A, { extendedTextMessage: { text: 'oi', contextInfo: { conversionSource: 'FB_Ads' } } }); assert.equal(conv.size, 1);
});
test('pedido completo: baixa estoque, toca alarme, confirma', async () => {
  await pedir(A, 3);
  assert.equal(cfg.estoque, 4); assert.equal(ped.size, 1); assert.match(saida[0], /3 tortinhas, R\$ 30.*20 minutos/); assert.ok(avisos.some(a => a.startsWith('PEDIDO: 3')));
  assert.match(mapa([...ped.values()][0]), /destination=-9\.47%2C-40\.82/);
});
test('segundo pedido com ele na rua ganha prazo maior', async () => {
  await pedir(A, 1); await mudarPedido([...ped.keys()][0], 'saiu'); await pedir(B, 1);
  const p = [...ped.values()][1]; assert.ok(p.prazo_min >= 45, String(p.prazo_min)); assert.match(saida[1], new RegExp(`${p.prazo_min} minutos`));
});
test('não vende mais do que tem', async () => {
  cfg.estoque = 2; await pedir(A, 3); assert.equal(ped.size, 0); assert.equal(cfg.estoque, 2); assert.match(saida[0], /Só tenho 2/);
});
test('dois clientes disputando o último pote', async () => {
  cfg.estoque = 1; for (const f of [A, B]) { await txt(f, 'Quero uma tortinha!'); await msg(f, onde); ia.push({ resposta: 'ok', qtd: 1, fechar: true }); }
  await Promise.all([responder(A), responder(B)]); assert.equal(ped.size, 1); assert.equal(cfg.estoque, 0); assert.ok(avisos.includes('Acabaram os potes'));
});
test('cancelar devolve o pote, uma vez só', async () => {
  await pedir(A, 2); await txt(A, 'desisti'); ia.push({ resposta: 'x', cancelar: true }); await responder(A);
  assert.equal(cfg.estoque, 7); await mudarPedido([...ped.keys()][0], 'cancelado'); assert.equal(cfg.estoque, 7);
});
test('IA inventa preço ou prazo: não sai', async () => {
  assert.ok(problema('Sai por R$ 8', 10, 20)); assert.ok(problema('chega em 10 minutos', 10, 20)); assert.equal(problema('3 dá R$ 30, chega em 20 minutos', 10, 20), null);
  await txt(A, 'Quero uma tortinha!'); ia.push({ resposta: 'faço por R$ 5' }, { resposta: 'faço por R$ 5' }); await responder(A); assert.match(saida[0], /R\$ 10/);
});
test('IA fora do ar: ainda fecha pedido', async () => {
  await txt(A, 'Quero uma tortinha!'); await responder(A); await txt(A, 'quero 2'); await responder(A); await msg(A, onde); await responder(A);
  assert.equal([...ped.values()][0]?.qtd, 2);
});
test('dono digitou: Jarvis se cala; eco do próprio Jarvis não conta', async () => {
  await txt(A, 'Quero uma tortinha!'); ia.push({ resposta: 'Quantas?' }); await responder(A);
  await txt(A, 'Quantas?', { fromMe: true }); assert.equal(conv.get(A)!.calado_ate, null);
  await txt(A, 'deixa comigo', { fromMe: true }); await txt(A, 'ok'); await responder(A); assert.equal(saida.length, 1);
});
test('mensagem durante o "digitando" não se perde', async () => {
  await txt(A, 'Quero uma tortinha!'); ia.push({ resposta: 'Quantas?' }, { resposta: 'Show, me manda a localização?', qtd: 2 });
  const env = mundo.enviar; mundo.enviar = async (i, x, d) => { mundo.enviar = env; await txt(A, '2'); return env(i, x, d); };
  await responder(A); assert.equal(conv.get(A)!.falas.at(-1)!.texto, '2'); await responder(A); assert.equal(conv.get(A)!.qtd, 2);
});
test('longe demais chama o dono; repetida é ignorada; desligado não responde', async () => {
  await txt(A, 'Quero uma tortinha!'); await msg(A, { locationMessage: { degreesLatitude: -9.0, degreesLongitude: -40.5 } }); ia.push({ resposta: 'ok', qtd: 1, fechar: true }); await responder(A);
  assert.equal(ped.size, 0); assert.ok(avisos.includes('Cliente longe'));
  await txt(B, 'Quero uma tortinha!', { id: 'dup' }); await txt(B, 'Quero uma tortinha!', { id: 'dup' }); assert.equal(conv.get(B)!.falas.length, 1);
  cfg.ligado = false; const s = saida.length; await responder(B); assert.equal(saida.length, s);
});
test('prazo parado é 20', () => assert.equal(prazo([], t), 20));
test('toque sem internet: vale a hora do toque, hora absurda é ignorada', async () => {
  await pedir(A, 1); const id = [...ped.keys()][0]; const toque = new Date(Date.parse(ped.get(id)!.criado_em) + 500).toISOString(); t += 600_000;
  await mudarPedido(id, 'saiu', toque); assert.equal(ped.get(id)!.saiu_em, toque);
  await pedir(B, 1); const id2 = [...ped.keys()][1]; await mudarPedido(id2, 'saiu', '2030-01-01T00:00:00Z'); assert.ok(Date.parse(ped.get(id2)!.saiu_em!) <= t);
});
const foto = { imageMessage: { mimetype: 'image/jpeg' } }, pdf = { documentWithCaptionMessage: { message: { documentMessage: { mimetype: 'application/pdf' } } } };
const ve = (o: any) => { mundo.ver = async () => JSON.stringify(o); };
test('comprovante antes de fechar: vai junto no pedido, sem confirmar pagamento', async () => {
  await txt(A, 'Quero uma tortinha!'); await msg(A, onde); ve({ tipo: 'comprovante', valor: '20,00', recebedor: 'Júlio César', data: '01/01 09:10' }); await msg(A, foto);
  ia.push({ resposta: 'ok', qtd: 2, fechar: true }); await responder(A); const p = [...ped.values()][0];
  assert.match(p.comprovante, /R\$ 20,00, para Júlio César/); assert.match(saida[0], /no Pix/); assert.doesNotMatch(saida[0], /comprovante/); assert.ok(avisos.includes('Comprovante de Pix')); assert.equal(conv.get(A)!.comprovante, '');
});
test('comprovante em PDF depois do pedido fechado entra no pedido certo', async () => {
  await pedir(A, 1); await pedir(B, 1); ve({ tipo: 'comprovante', valor: 10 }); await msg(B, pdf); const [a, b] = [...ped.values()]; assert.equal(a.comprovante, ''); assert.match(b.comprovante, /10,00/);
});
test('foto da casa vira referência; foto ilegível chama o dono; número na foto não vira quantidade', async () => {
  await txt(A, 'Quero uma tortinha!'); ve({ tipo: 'lugar', descricao: 'portão azul, número 68' }); await msg(A, foto); assert.match(conv.get(A)!.endereco, /portão azul/);
  mundo.ver = async () => null; await msg(A, foto); assert.ok(avisos.includes('Olha essa foto')); await responder(A); assert.equal(conv.get(A)!.qtd, 0);
});
test('nunca diz que o Pix caiu', () => {
  for (const r of ['Seu pix caiu aqui!', 'Pagamento confirmado!', 'Recebi o pagamento, valeu!']) assert.ok(problema(r, 10, 20), r);
  assert.equal(problema('Recebi teu comprovante, o pagamento vai ser conferido!', 10, 20), null);
});
test('foto de amigo: nem abre', async () => { let abriu = false; mundo.ver = async () => { abriu = true; return null; }; await msg(A, foto); assert.equal(abriu, false); assert.equal(conv.size, 0); });
test('comprovante repetido ou de valor menor acende alerta', async () => {
  const codigo = 'E1234567820270101091012345'; await pedir(A, 2); await pedir(B, 2);
  ve({ tipo: 'comprovante', valor: 20, codigo }); await msg(A, foto); ve({ tipo: 'comprovante', valor: 5, codigo }); await msg(B, foto);
  const [a, b] = [...ped.values()]; assert.doesNotMatch(a.comprovante, /ATENÇÃO/); assert.match(b.comprovante, /JÁ USADO/); assert.match(b.comprovante, /menor que os R\$ 20/);
});
test('comprovante não tem resposta, mas avisa o dono; pergunta pendente continua valendo', async () => {
  await pedir(A, 1); const s = saida.length; ve({ tipo: 'comprovante', valor: 10 });
  await msg(A, foto); await msg(A, { imageMessage: { mimetype: 'image/jpeg', caption: 'tá aí o pix' } }); ia.push({ resposta: 'não era pra sair' }); await responder(A);
  assert.equal(saida.length, s); assert.ok(avisos.includes('Comprovante de Pix')); ia = [];
  await txt(A, 'demora muito?'); await msg(A, foto); ia.push({ resposta: 'Já já chega!' }); await responder(A); assert.equal(saida.at(-1), 'Já já chega!');
});
import { montarPrompt as mp, numeros, assumir, simular } from '../api/lib/tortinha';
test('treino entra no prompt; dúvida fica marcada para ensinar', async () => {
  cfg.treino = 'Dura 2 dias na geladeira.'; await txt(A, 'Quero uma tortinha!'); assert.match(mp(conv.get(A)!, cfg, 20), /ENSINOU[\s\S]*Dura 2 dias/);
  await txt(A, 'entrega em Juazeiro?'); ia.push({ resposta: 'Vou confirmar e te falo!', chamar_dono: true }); await responder(A);
  assert.deepEqual(conv.get(A)!.falas.filter(f => f.duvida).map(f => f.texto), ['entrega em Juazeiro?']);
});
test('assumir cala e devolver volta; simular não envia', async () => {
  await txt(A, 'Quero uma tortinha!'); await assumir(A, true); await responder(A); assert.equal(saida.length, 0);
  await assumir(A, false); ia.push({ resposta: 'Quantas?' }); await responder(A); assert.equal(saida.length, 1);
  ia.push({ resposta: 'É R$ 10!' }); assert.equal(await simular('quanto é?'), 'É R$ 10!'); assert.equal(saida.length, 1); assert.equal(conv.size, 1);
});
test('números: dia da Bahia, cancelado fora', async () => {
  await pedir(A, 2); await pedir(B, 1); await mudarPedido([...ped.keys()][1], 'cancelado'); const n = numeros([...ped.values()], [...conv.values()], t);
  assert.equal(n.potes, 2); assert.equal(n.total, 20); assert.equal(n.clientes, 2); assert.equal(n.compraram, 1); assert.equal(n.cancelados, 1); assert.equal(n.pico, 8); assert.equal(n.dias[6].potes, 2);
});

import { definirModo, enviarComoDono, totalDe } from '../api/lib/tortinha';
const C = '5574999990003';
test('quem já falava com o dono: assistente não responde, só sugere; dono envia', async () => {
  sabidos.add(C); await txt(C, 'Quero uma tortinha!'); assert.equal(conv.get(C)!.modo, 'sugerir'); assert.ok(avisos.includes('Conhecido teu chamou'));
  ia.push({ resposta: 'Oi! Quantas tu quer?', qtd: 2, fechar: true }); await responder(C); assert.equal(saida.length, 0); assert.equal(ped.size, 0); assert.equal(conv.get(C)!.sugestao, 'Oi! Quantas tu quer?');
  await enviarComoDono(C, 'Oi, irmã!'); assert.deepEqual(saida, ['Oi, irmã!']); assert.equal(conv.get(C)!.falas.at(-1)!.de, 'dono'); assert.equal(conv.get(C)!.sugestao, '');
});
test('conversa pessoal vira conhecida sem guardar texto; depois do anúncio só sugere', async () => {
  const D = '5574999990004'; await txt(D, 'e aí, mano'); assert.equal(conv.size, 0); assert.ok(sabidos.has(D)); await txt(D, 'Quero uma tortinha!'); assert.equal(conv.get(D)!.modo, 'sugerir');
});
test('dono escolhe: liberar com ou sem o 9, e ignorar', async () => {
  const E9 = '5574988887777', E = '557488887777'; sabidos.add(E); await definirModo(E9, 'auto'); await txt(E, 'tem hoje?'); ia.push({ resposta: 'Tem sim! Quantas?' }); await responder(E); assert.equal(saida.length, 1);
  await definirModo(E, 'off'); const n2 = conv.get(E)!.falas.length; await txt(E, 'Quero uma tortinha!'); assert.equal(conv.get(E)!.falas.length, n2);
});
test('Pix: chave vai exata, sozinha; IA não pode escrever chave', async () => {
  cfg.pix = 'a@b.com'; cfg.pixNome = 'Júlio'; await txt(A, 'Quero uma tortinha!'); ia.push({ resposta: 'te mando', qtd: 2, mandar_pix: true }); await responder(A);
  assert.match(saida[0], /R\$ 20, no nome de Júlio/); assert.equal(saida[1], 'a@b.com'); assert.match(saida[2], /localização/);
  assert.ok(problema('a chave é x@y.com', 10, 20)); assert.ok(problema('pix 67996242000158', 10, 20));
});
test('6 por 50 só com divulgação', async () => {
  cfg.troca = { min: 6, desconto: 10 }; assert.equal(totalDe(6, cfg, false), 60); assert.equal(totalDe(6, cfg, true), 50); assert.equal(totalDe(5, cfg, true), 50);
  await txt(A, 'Quero uma tortinha!'); await msg(A, onde); ia.push({ resposta: 'ok', qtd: 6, fechar: true, troca: true }); await responder(A); const p = [...ped.values()][0]; assert.equal(p.total, 50); assert.equal(p.troca, true); assert.match(saida[0], /R\$ 50.*posta marcando/);
});
test('anúncio de outra empresa não aciona; o da tortinha no topo aciona', async () => {
  const ad = (title: string) => ({ key: { id: `m${n++}`, remoteJid: '9@lid', fromMe: false }, message: { conversation: 'oi' }, contextInfo: { externalAdReply: { title, sourceType: 'ad', ctwaClid: 'x' } } });
  await receber(ad('Curso de inglês')); assert.equal(conv.size, 0); sabidos.clear(); await receber({ ...ad('Tortinha de abacate por R$ 10'), key: { id: 'z1', remoteJid: '8@lid', fromMe: false } }); assert.equal(conv.get('8@lid')?.modo, 'auto');
});

test('falou R$ 50 ao fechar: cobra 50; "não sei" não é endereço', async () => {
  cfg.troca = { min: 6, desconto: 10 }; await txt(A, 'Quero uma tortinha!'); ia.push({ resposta: 'Me diz a rua?', qtd: 1, endereco: 'Não sei' }); await responder(A); assert.equal(conv.get(A)!.endereco, '');
  await msg(A, onde); ia.push({ resposta: 'Fechado, 6 por R$ 50 postando!', qtd: 6, fechar: true }); await responder(A); assert.equal([...ped.values()][0].total, 50);
});
