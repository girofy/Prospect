@echo off
set "SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "iex (((Get-Content -LiteralPath $env:SELF -Raw) -split '(?m)^#PARTE#\r?$')[1])"
pause
exit /b
#PARTE#
# Cria o botao "Girofy Painel" na area de trabalho e liga junto com o Windows.
$partes = (Get-Content -LiteralPath $env:SELF -Raw) -split '(?m)^#PARTE#\r?$'
$raiz = 'C:\girofy'
if (-not (Test-Path $raiz)) { Write-Host 'A pasta C:\girofy nao existe. Rode primeiro o instalar.bat.' -ForegroundColor Red; return }
Set-Content -LiteralPath "$raiz\girofy.ps1" -Value $partes[2] -Encoding ASCII

# icone: um .ico simples em volta do PNG da marca
$png = "$raiz\Prospect\public\icon-192.png"
$ico = "$raiz\girofy.ico"
if (Test-Path $png) {
  $b = [IO.File]::ReadAllBytes($png)
  [byte[]]$cab = @(0,0,1,0,1,0,192,192,0,0,1,0,32,0) + [BitConverter]::GetBytes([int]$b.Length) + [BitConverter]::GetBytes([int]22)
  [IO.File]::WriteAllBytes($ico, [byte[]]($cab + $b))
}

$shell = New-Object -ComObject WScript.Shell
foreach ($pasta in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Startup'))) {
  $a = $shell.CreateShortcut((Join-Path $pasta 'Girofy Painel.lnk'))
  $a.TargetPath = 'powershell.exe'
  $a.Arguments = "-NoProfile -ExecutionPolicy Bypass -File $raiz\girofy.ps1"
  $a.WorkingDirectory = $raiz
  if (Test-Path $ico) { $a.IconLocation = $ico }
  $a.Save()
}
Write-Host 'Pronto. O botao "Girofy Painel" esta na area de trabalho.' -ForegroundColor Green
#PARTE#
# Liga o Girofy: atualiza, sobe a Evolution e o painel e abre o navegador.
$raiz = 'C:\girofy'
$app = "$raiz\Prospect"
$evo = "$raiz\evolution-api"

function Porta($n) {
  $c = New-Object Net.Sockets.TcpClient
  try { $c.Connect('localhost', $n); $true } catch { $false } finally { $c.Close() }
}
function Parar($msg) { Write-Host $msg -ForegroundColor Red; Read-Host 'Tire uma foto e aperte Enter'; exit 1 }
function Esperar($n, $nome) {
  for ($i = 0; $i -lt 90; $i++) { if (Porta $n) { return }; Start-Sleep 2 }
  Parar "$nome nao ligou. Abra a janela minimizada dele e veja o erro."
}

if (-not (Test-Path "$app\server.js") -or -not (Test-Path "$app\.env") -or -not (Test-Path "$evo\dist\main.js")) {
  Parar 'A instalacao nao terminou. Rode o instalar.bat de novo.'
}

if (Porta 3000) { Start-Process 'http://localhost:3000'; exit }

Write-Host 'Procurando atualizacao...'
Set-Location $app
git fetch --quiet origin main
if ($LASTEXITCODE -eq 0 -and (git rev-parse HEAD) -ne (git rev-parse origin/main)) {
  Write-Host 'Atualizando. No HD pode levar alguns minutos.'
  $antes = git rev-parse HEAD
  git checkout --quiet -- server.js package-lock.json
  git checkout --quiet main
  git merge --quiet --ff-only origin/main
  if ($LASTEXITCODE -eq 0) {
    git diff --quiet $antes HEAD -- package-lock.json
    if ($LASTEXITCODE -ne 0) { npm install --no-audit --no-fund }
    npm run build
  } else { Write-Host 'Nao deu para atualizar. Vou ligar a versao atual.' }
}

if (-not (Porta 8080)) {
  Write-Host 'Ligando o WhatsApp...'
  Start-Process cmd -ArgumentList '/k', 'title Evolution && node dist\main' -WorkingDirectory $evo -WindowStyle Minimized
  Esperar 8080 'O WhatsApp (Evolution)'
}
Write-Host 'Ligando o painel...'
Start-Process cmd -ArgumentList '/k', 'title Painel Girofy && node --env-file=.env server.js' -WorkingDirectory $app -WindowStyle Minimized
Esperar 3000 'O painel'
Start-Process 'http://localhost:3000'
