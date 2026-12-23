# Instala o Girofy (painel + Evolution) no Windows 10, sem Docker.
$ErrorActionPreference = 'Stop'
$raiz = 'C:\girofy'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path

function Passo($t) { Write-Host "`n>> $t" -ForegroundColor Cyan }
function Conferir($o) { if ($LASTEXITCODE -ne 0) { throw "Falhou em: $o. Tire uma foto desta tela e mande para o Claude." } }
function Gerar { -join ((1..48) | ForEach-Object { '{0:x}' -f (Get-Random -Maximum 16) }) }

Passo 'Conferindo Git e Node.js'
$faltou = $false
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { winget install -e --id Git.Git; $faltou = $true }
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node -or [int]((node -v).TrimStart('v').Split('.')[0]) -lt 22) { winget install -e --id OpenJS.NodeJS.LTS; $faltou = $true }
if ($faltou) { Write-Host "`nInstalei o que faltava. FECHE esta janela e abra o instalar.bat de novo." -ForegroundColor Yellow; return }

Passo 'Baixando o código'
New-Item -ItemType Directory -Force -Path $raiz | Out-Null
if (-not (Test-Path "$raiz\Prospect")) { git clone --depth 1 https://github.com/girofy/Prospect "$raiz\Prospect"; Conferir 'baixar o painel' }
if (-not (Test-Path "$raiz\evolution-api")) { git clone --depth 1 --branch 2.3.7 https://github.com/EvolutionAPI/evolution-api "$raiz\evolution-api"; Conferir 'baixar a Evolution' }

Passo 'Arquivos de configuração'
$app = "$raiz\Prospect\.env"; $evo = "$raiz\evolution-api\.env"
if (-not (Test-Path $app) -or -not (Test-Path $evo)) {
  $chave = Gerar; $token = Gerar
  $utf8 = New-Object System.Text.UTF8Encoding($false)
  foreach ($par in @(@('app.env.modelo', $app), @('evolution.env.modelo', $evo))) {
    $txt = [IO.File]::ReadAllText("$aqui\$($par[0])", $utf8).Replace('__CHAVE__', $chave).Replace('__TOKEN__', $token)
    [IO.File]::WriteAllText($par[1], $txt, $utf8)
  }
}
while (Select-String -Path $app, $evo -Pattern '^[A-Z_]+=COLE_AQUI' -Quiet) {
  Write-Host 'Vão abrir dois blocos de notas. Cole os valores do Render, salve (Ctrl+S) e feche os dois.'
  Start-Process notepad $app -Wait
  Start-Process notepad $evo -Wait
}

Passo 'Instalando o painel (no HD pode levar 10 minutos)'
Set-Location "$raiz\Prospect"
npm ci --no-audit --no-fund; Conferir 'instalar o painel'
npm run build; Conferir 'compilar o painel'

Passo 'Instalando a Evolution (no HD pode levar 20 minutos)'
Set-Location "$raiz\evolution-api"
npm ci --no-audit --no-fund; Conferir 'instalar a Evolution'
npm run db:generate; Conferir 'gerar o cliente do banco'
npm run build; Conferir 'compilar a Evolution'

Passo 'Impedindo o notebook de dormir (ligado na tomada)'
powercfg /change standby-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
powercfg /setacvalueindex SCHEME_CURRENT SUB_BUTTONS LIDACTION 0
powercfg /setactive SCHEME_CURRENT

Copy-Item "$aqui\iniciar.bat" "$raiz\iniciar.bat" -Force
Write-Host "`nPronto. Para ligar o sistema, abra C:\girofy\iniciar.bat" -ForegroundColor Green
