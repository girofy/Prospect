// Prova que Girofy e tortinha não se cruzam: mensagens, banco, prompt e conexão.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.EVOLUTION_WEBHOOK_TOKEN = 't'; process.env.SUPABASE_URL = 'http://banco.local'; process.env.SUPABASE_SERVICE_KEY = 'x';
process.env.EVOLUTION_URL = 'http://evo.local'; process.env.EVOLUTION_API_KEY = 'k'; process.env.EVOLUTION_INSTANCE = 'prospectfy';
const urls: string[] = [];
globalThis.fetch = (async (u: any) => { urls.push(String(u?.url || u)); return new Response('[]', { status: 200, headers: { 'content-type': 'application/json' } }); }) as any;
const { default: webhook } = await import('../api/_handlers/evolution-webhook');
const { default: pairing } = await import('../api/_handlers/pairing');
const { montarPrompt, mundo } = await import('../api/lib/tortinha');
mundo.esperaMs = () => 9e6; mundo.avisar = async () => true;
const res = () => { const r: any = { code: 0, setHeader() {}, status(c: number) { r.code = c; return r; }, json(b: any) { r.body = b; return r; }, end() { return r; } }; return r; };
const chega = async (instance: string, texto: string, id: string, sender?: string) => { urls.length = 0; await webhook({ method: 'POST', url: '/api/evolution/webhook?token=t', body: { event: 'messages.upsert', instance, sender, data: { key: { id, remoteJid: '5574999990001@s.whatsapp.net', fromMe: false }, pushName: 'Ana', message: { conversation: texto } } } }, res()); return urls.filter(u => u.includes('/rest/v1/') ).map(u => u.split('/rest/v1/')[1].split('?')[0]); };

test('mensagem da tortinha só toca nas tabelas da tortinha', async () => {
  const t = await chega('tortinha', 'Quero uma tortinha!', 'a');
  assert.ok(t.includes('tortinha_conversas')); assert.ok(!t.some(x => ['contacts', 'messages', 'knowledge', 'learnings', 'audit_logs'].includes(x)), t.join());
});
test('amigo no WhatsApp pessoal: nada da Girofy é acionado', async () => {
  const t = await chega('tortinha', 'quanto custa um site?', 'b'); assert.deepEqual([...new Set(t)], ['tortinha_conversas', 'tortinha_conhecidos']);
});
test('mensagem da Girofy nunca toca na tortinha', async () => {
  const t = await chega('prospectfy', 'Quero uma tortinha!', 'c'); assert.ok(t.includes('contacts')); assert.ok(!t.some(x => x.startsWith('tortinha')), t.join());
});
test('prompts separados', () => {
  const c: any = { id: '1', nome: '', falas: [], qtd: 0, endereco: '', lat: null, lng: null, pagamento: '', comprovante: '' };
  assert.doesNotMatch(montarPrompt(c, { ligado: true, estoque: 7, preco: 10, pix: '' }, 20), /girofy|\bsites?\b|landing/i);
  const g = fs.readFileSync('api/lib/gemini.ts', 'utf8'); assert.doesNotMatch(g.slice(0, g.indexOf('// Texto puro pela mesma cadeia')), /tortinha|abacate/i);
  const f = g.slice(g.indexOf('export async function completarTexto')); assert.doesNotMatch(f, /SYSTEM_PROMPT|loadKnowledge|getTopLearnings/);
});
test('painel da Girofy recusa o número da tortinha', async () => {
  for (const n of ['5574981017188', '557481017188']) { const r = res(); await pairing({ method: 'POST', body: { action: 'request_code', phoneNumber: n } }, r); assert.equal(r.code, 409); }
});
test('chip errado conectado: nenhuma conversa entra', async () => {
  assert.deepEqual(await chega('prospectfy', 'oi', 'd', '557481017188@s.whatsapp.net'), []);
  assert.deepEqual(await chega('tortinha', 'Quero uma tortinha!', 'e', '557488126578@s.whatsapp.net'), []);
  assert.deepEqual(await chega('prospectfy', 'oi', 'f', '5511977770000@s.whatsapp.net'), []);
});
test('chip certo, com ou sem o 9: entra', async () => {
  assert.ok((await chega('tortinha', 'Quero uma tortinha!', 'g', '557481017188@s.whatsapp.net')).includes('tortinha_conversas'));
  assert.ok((await chega('prospectfy', 'oi', 'h', '5574988126578:12@s.whatsapp.net')).includes('contacts'));
});
test('cada painel recusa o número do outro', async () => {
  const r = res(); await pairing({ method: 'POST', body: { action: 'request_code', phoneNumber: '5511977770000' } }, r); assert.equal(r.code, 409);
  const { default: tort } = await import('../api/_handlers/tortinha'); const q = res(); await tort({ method: 'POST', body: { acao: 'conectar', numero: '557488126578' } }, q); assert.equal(q.code, 409);
});
