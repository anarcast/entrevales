<#
 criar-issues.ps1 — cria no GitHub as labels e as Issues de docs/relatorios/issues_pendentes.json.
 Requisitos (uma vez): instalar o GitHub CLI (winget install GitHub.cli) e autenticar: gh auth login (login Google no navegador).
 Uso:  .\ferramentas\criar-issues.ps1 [-Teste]   # -Teste só mostra o que criaria
 Seguro para repetir: pula Issues cujo título já existe.
#>
param([switch]$Teste,[string]$Repo='anarcast/entrevales')
if(-not (Get-Command gh -ErrorAction SilentlyContinue)){throw 'gh não instalado: winget install GitHub.cli'}
$raiz=(git -C $PSScriptRoot rev-parse --show-toplevel).Trim()
$dados=Get-Content "$raiz\docs\relatorios\issues_pendentes.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$labels=@{}
foreach($i in $dados){foreach($l in $i.labels){$labels[$l]=1}}
foreach($l in 'prioridade:alta','prioridade:media','prioridade:baixa','status:pronta','status:em-andamento','status:bloqueada','status:revisao'){$labels[$l]=1}
$cor=@{ia='1d76db';prioridade='d93f0b';status='0e8a16'}
$ex=(gh label list --repo $Repo --limit 200 --json name | ConvertFrom-Json).name
foreach($l in $labels.Keys){ if($ex -notcontains $l){ $c=$cor[($l -split ':')[0]]; if(-not $c){$c='ededed'}
  if($Teste){"label: $l"}else{gh label create $l --color $c --repo $Repo | Out-Null} } }
$tit=(gh issue list --repo $Repo --state all --limit 1000 --json title | ConvertFrom-Json).title
$n=0
foreach($i in $dados){
  if($tit -contains $i.title){continue}
  if($Teste){"issue: $($i.title)  [$($i.labels -join ', ')]";continue}
  $tmp=New-TemporaryFile;[IO.File]::WriteAllText($tmp,$i.body,(New-Object Text.UTF8Encoding $false))
  $args=@('issue','create','--repo',$Repo,'--title',$i.title,'--body-file',$tmp);foreach($l in $i.labels){$args+=@('--label',$l)}
  gh @args | Out-Null;Remove-Item $tmp;$n++
}
"Criadas: $n"