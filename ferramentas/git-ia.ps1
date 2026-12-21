<#
 git-ia.ps1 — fluxo de versionamento para várias IAs na mesma máquina, sem pisar umas nas outras.
 Cada IA trabalha num WORKTREE próprio (pasta separada, branch separada, mesmo repositório .git).
 Uso (a partir de qualquer pasta do projeto):
   .\ferramentas\git-ia.ps1 iniciar    -IA claude2 -Tarefa urbano-casa-comercio [-Issue 12]
   .\ferramentas\git-ia.ps1 sincronizar            # dentro do worktree: traz main e refaz a base (rebase)
   .\ferramentas\git-ia.ps1 entregar   -Mensagem "feat: casa de comércio" [-Sem-Push]
   .\ferramentas\git-ia.ps1 status                 # worktrees, branches, atrasos, mudanças
   .\ferramentas\git-ia.ps1 limpar     -IA claude2 -Tarefa urbano-casa-comercio   # após o merge
   .\ferramentas\git-ia.ps1 instalar               # liga os hooks (rodar uma vez por clone)
 Pastas: $env:SIMULADOR_IAS (padrão: %USERPROFILE%\SimuladorIAs) — fora do OneDrive de propósito.
#>
param(
  [Parameter(Position=0)][ValidateSet('iniciar','sincronizar','entregar','status','limpar','instalar')][string]$Cmd='status',
  [string]$IA,[string]$Tarefa,[string]$Mensagem,[int]$Issue=0,[switch]${Sem-Push}
)
$ErrorActionPreference='Continue'
$raiz=(git -C $PSScriptRoot rev-parse --show-toplevel).Trim()
$comum=(git -C $raiz rev-parse --git-common-dir).Trim()
if(-not [IO.Path]::IsPathRooted($comum)){$comum=Join-Path $raiz $comum}
$principal=Split-Path $comum -Parent   # pasta do clone original
$base=if($env:SIMULADOR_IAS){$env:SIMULADOR_IAS}else{Join-Path $env:USERPROFILE 'SimuladorIAs'}
function Existe($ref){git -C $principal show-ref --verify --quiet $ref; $LASTEXITCODE -eq 0}
function Slug($t){(($t.ToLower() -replace '[^a-z0-9]+','-').Trim('-'))}
function Tronco{ $r=git -C $principal symbolic-ref --short refs/remotes/origin/HEAD 2>$null; if($LASTEXITCODE -eq 0 -and $r){return ($r -replace '^origin/','')}; foreach($b in 'main','master'){if(Existe "refs/heads/$b"){return $b}}; 'main' }
$T=Tronco
switch($Cmd){
 'instalar'{ git -C $principal config core.hooksPath ferramentas/hooks; git -C $principal config merge.union.driver true; "Hooks ligados (core.hooksPath=ferramentas/hooks)." }
 'iniciar'{
   if(-not $IA -or -not $Tarefa){throw 'Informe -IA e -Tarefa.'}
   $ia=Slug $IA;$ta=Slug $Tarefa;$br="ia/$ia/$ta";$dir=Join-Path $base "$ia\$ta"
   git -C $principal config core.hooksPath ferramentas/hooks
   git -C $principal fetch origin 2>$null
   $de=if(Existe "refs/remotes/origin/$T"){"origin/$T"}else{$T}
   if(Test-Path $dir){throw "Worktree já existe: $dir"}
   New-Item -ItemType Directory -Force (Split-Path $dir) | Out-Null
   git -C $principal worktree add -b $br $dir $de
   if($Issue){Set-Content -Path (Join-Path $dir '.git-issue') -Value $Issue}
   "OK. Branch: $br`nPasta de trabalho (edite SÓ aqui): $dir`nBuild: powershell -File `"$dir\build.ps1`" (gera Entrevales.html dentro do worktree)"
 }
 'sincronizar'{
   $br=(git -C $PWD rev-parse --abbrev-ref HEAD).Trim()
   if($br -notlike 'ia/*'){throw "Rode dentro de um worktree de IA (branch atual: $br)."}
   if(git status --porcelain){throw 'Há mudanças não commitadas: rode "entregar -Sem-Push" (commit local) antes.'}
   git fetch origin; $de=if(Existe "refs/remotes/origin/$T"){"origin/$T"}else{$T}
   git rebase $de
   if($LASTEXITCODE -ne 0){git rebase --abort; throw "Conflito no rebase sobre $de. Rebase abortado; resolva conversando em COLABORACAO.md e tente de novo (ou git merge $de manualmente)."}
   "Sincronizado com $de."
 }
 'entregar'{
   $br=(git rev-parse --abbrev-ref HEAD).Trim()
   if($br -notlike 'ia/*/*'){throw "Rode dentro de um worktree de IA (branch: $br)."}
   if(-not $Mensagem){throw 'Informe -Mensagem.'}
   git add -A
   if(git status --porcelain){ $ia=($br -split '/')[1]
     git commit -m $Mensagem -m "IA: $ia" }
   if(${Sem-Push}){return "Commit local feito em $br."}
   git push -u origin $br
   if($LASTEXITCODE -ne 0){throw 'Push falhou (login no Git/GitHub feito? peça ao usuário rodar "git push" uma vez para autenticar).'}
   $url=(git remote get-url origin) -replace '\.git$',''
   "Enviado. Abra o Pull Request: $url/compare/$T...$($br)?expand=1"
   if(Get-Command gh -ErrorAction SilentlyContinue){"(gh instalado: gh pr create --base $T --fill)"}
 }
 'status'{
   git -C $principal fetch origin 2>$null
   "Tronco: $T"; git -C $principal worktree list
   "`nBranches de IA (à frente/atrás do tronco):"
   foreach($b in (git -C $principal for-each-ref --format='%(refname:short)' 'refs/heads/ia/*')){
     $ab=(git -C $principal rev-list --left-right --count "$T...$b").Trim() -split '\s+'
     "{0,-45} +{1} commits  (tronco +{2} à frente)" -f $b,$ab[1],$ab[0] }
 }
 'limpar'{
   $ia=Slug $IA;$ta=Slug $Tarefa;$dir=Join-Path $base "$ia\$ta";$br="ia/$ia/$ta"
   git -C $principal worktree remove $dir
   git -C $principal branch -d $br
   "Removidos: $dir e a branch local $br."
 }
}