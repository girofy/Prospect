import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { SettingsGroup, SettingsRow } from './Settings';

// O navegador avisa uma vez só, logo ao abrir. Guarda o aviso até a pessoa entrar em Ajustes.
let aviso: any = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e; window.dispatchEvent(new Event('painel:instalar')); });

export default function InstallApp() {
  const [, redesenha] = useState(0);
  useEffect(() => {
    const f = () => redesenha(n => n + 1);
    window.addEventListener('painel:instalar', f);
    return () => window.removeEventListener('painel:instalar', f);
  }, []);
  const instalado = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (instalado || (!aviso && !ios)) return null;
  const icon = <Download className="w-[18px] h-[18px]" />;
  return (
    <SettingsGroup title="Aplicativo">
      {ios
        ? <SettingsRow icon={icon} label="Instalar no iPhone" hint="Toque em Compartilhar e depois em Adicionar à Tela de Início" />
        : <SettingsRow icon={icon} label="Instalar o aplicativo" hint="Abre direto da tela inicial" onClick={async () => { const a = aviso; aviso = null; await a.prompt(); redesenha(n => n + 1); }} />}
    </SettingsGroup>
  );
}
