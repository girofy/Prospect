import './demo/boot';
import {Component, StrictMode, useEffect, useState, FormEvent, type ReactNode} from 'react';
import './ui/InstallApp';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initTheme } from './ui/theme';

initTheme();
if ('serviceWorker' in navigator && !import.meta.env.VITE_DEMO) navigator.serviceWorker.register('/sw.js').catch(() => {});

const TOKEN_KEY = 'girofy_painel_token';

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // navegador sem storage: a sessão dura só a aba
  }
}

// Todo fetch para /api leva o token. Se o servidor responder 401, o painel volta para o login.
const originalFetch = window.fetch.bind(window);
window.fetch = (input: RequestInfo | URL, init: RequestInit = {}) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname : (input as Request).url;
  if (url.startsWith('/api/') || url.startsWith('/api?')) {
    const token = readToken();
    const headers = new Headers(init.headers || {});
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return originalFetch(input, {...init, headers}).then(res => {
      if (res.status === 401 && !url.startsWith('/api/login')) {
        saveToken(null);
        window.dispatchEvent(new Event('painel:logout'));
      }
      return res;
    });
  }
  return originalFetch(input, init);
};

function LoginGate() {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const check = async () => {
      const token = readToken();
      if (!token) {
        setReady(true);
        return;
      }
      try {
        const res = await window.fetch('/api/login', {method: 'GET'});
        setAuthed(res.ok || res.status !== 401); // só 401 pede senha de novo; servidor fora vira aviso no painel
      } catch {
        setAuthed(true);
      }
      setReady(true);
    };
    check();
    const onLogout = () => setAuthed(false);
    window.addEventListener('painel:logout', onLogout);
    return () => window.removeEventListener('painel:logout', onLogout);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await window.fetch('/api/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password}),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        saveToken(data.token);
        setAuthed(true);
        setPassword('');
      } else {
        setError(data.error || 'Não foi possível entrar.');
      }
    } catch {
      setError('Sem conexão com o servidor.');
    } finally {
      setBusy(false);
    }
  };

  if (!ready) return null;
  if (authed) return <App />;

  return (
    <div style={{minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: '#f5f7fb', fontFamily: 'system-ui, sans-serif'}}>
      <form onSubmit={submit} style={{width: '100%', maxWidth: 360, background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 4px 24px rgba(0,0,0,.08)'}}>
        <h1 style={{fontSize: 20, margin: '0 0 4px'}}>Painel Girofy</h1>
        <p style={{margin: '0 0 16px', color: '#667', fontSize: 14}}>Digite a senha do painel.</p>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Senha"
          style={{width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 10, border: '1px solid #ccd', fontSize: 16}}
        />
        {error && <p style={{color: '#c33', fontSize: 14, margin: '10px 0 0'}}>{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          style={{marginTop: 14, width: '100%', padding: 12, borderRadius: 10, border: 0, background: '#0b5cad', color: '#fff', fontSize: 16, fontWeight: 600}}
        >
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}

// Um erro numa tela mostra um aviso, em vez de deixar o painel em branco.
class Protecao extends Component<{children: ReactNode}, {erro: boolean}> {
  declare props: {children: ReactNode};
  state = {erro: false};
  static getDerivedStateFromError() { return {erro: true}; }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div role="alert" style={{minHeight: '100dvh', display: 'grid', placeContent: 'center', gap: 16, padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif'}}>
        <p>Esta tela deu erro. Seus dados continuam salvos.</p>
        <button onClick={() => location.reload()} style={{padding: 12, borderRadius: 10, border: 0, background: '#111214', color: '#fff', fontSize: 16}}>Recarregar</button>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Protecao>{import.meta.env.VITE_DEMO ? <App /> : <LoginGate />}</Protecao>
  </StrictMode>,
);
