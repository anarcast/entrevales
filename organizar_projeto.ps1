# Reorganização segura da raiz do Entrevales
# Uso:
#   .\organizar_projeto.ps1          -> modo simulação (mostra o que será movido, sem alterar nada)
#   .\organizar_projeto.ps1 -Apply   -> executa os movimentos criando as pastas necessárias
#
# NÃO move arquivos usados diretamente por build.ps1 (41 *.js, index.html, style.css, *.ttf),
# nem Entrevales.html, AGENTS.md, COLABORACAO.md, RELATORIOS_IAS.xlsx, Abrir simulador.bat,
# MANUS\ ou MaterialApoio\. Não apaga nenhum arquivo.

param([switch]$Apply)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

$moves = @(
  # Documentos de planejamento e especificações
  @{ Dest = 'docs\planos'; Files = @(
    'PLANO_ACORDADO.md', 'PLANO_MUNDO.md', 'PLANO_SUGESTOES.md',
    'PLANO_EXPANSAO_GEMINI.md', 'CHECKLIST_OSTROM_2A_POCO.md',
    'COORDENACAO_SOCIAL.md', 'MAPA_ACOES_GEMINI.md',
    'INSIGHTS_PLANEJAMENTO_GEMINI.md', 'SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md'
  )},
  # Relatórios, históricos e guias de uso
  @{ Dest = 'docs\relatorios'; Files = @(
    'FREQUENCIAS.md', 'FUNDOS.md', 'RELATORIO_CODEX.md',
    'HISTORICO_CODEX.md', 'CONSOLE.md'
  )},
  # Scripts de ensaio / bateria (CJS)
  @{ Dest = 'ensaios\scripts'; Patterns = @('ensaio-*.cjs', 'lab.cjs', 'resultados-*.cjs') },
  # Saídas brutas de testes e baterias
  @{ Dest = 'ensaios\resultados'; Patterns = @('*.jsonl', 'resultados-*.json', 'resultados-*.csv') },
  # Arquivos legados / rascunhos não listados em build.ps1
  @{ Dest = 'legado'; Files = @('econ-prior.js', 'social-prior.js', 'contract.txt', 'tempo.txt') },
  # Licenças de fontes (os .ttf permanecem na raiz até Fase 2 do build.ps1)
  @{ Dest = 'assets\fontes_licencas'; Files = @('nunito.txt', 'pixelifysans.txt') }
)

# Arquivos com reserva ativa conhecidos — ignorar até liberação no COLABORACAO.md
$skip = @('ensaio-164.cjs', 'resultados-164.json', 'ensaio-cavalos-169.cjs', 'resultados-169.json')

$count = 0
foreach ($group in $moves) {
  $destDir = Join-Path $root $group.Dest
  $targets = @()
  if ($group.Files) {
    foreach ($f in $group.Files) {
      $p = Join-Path $root $f
      if (Test-Path -LiteralPath $p) { $targets += Get-Item -LiteralPath $p }
    }
  }
  if ($group.Patterns) {
    foreach ($pat in $group.Patterns) {
      $targets += Get-ChildItem -LiteralPath $root -File -Filter $pat
    }
  }
  $targets = $targets | Sort-Object FullName -Unique

  foreach ($item in $targets) {
    if ($skip -contains $item.Name) {
      Write-Host "[RESERVADO - PULADO] $($item.Name)" -ForegroundColor Yellow
      continue
    }
    $targetPath = Join-Path $destDir $item.Name
    if (Test-Path -LiteralPath $targetPath) {
      Write-Host "[JÁ EXISTE - PULADO] $($group.Dest)\$($item.Name)" -ForegroundColor DarkYellow
      continue
    }
    if ($Apply) {
      New-Item -ItemType Directory -Force -Path $destDir | Out-Null
      Move-Item -LiteralPath $item.FullName -Destination $targetPath
      Write-Host "[MOVIDO] $($item.Name) -> $($group.Dest)\" -ForegroundColor Green
    } else {
      Write-Host "[SIMULAÇÃO] $($item.Name) -> $($group.Dest)\" -ForegroundColor Cyan
    }
    $count++
  }
}

Write-Host ""
if ($Apply) {
  Write-Host "Concluído: $count arquivo(s) movido(s). Nenhuma exclusão realizada." -ForegroundColor Green
} else {
  Write-Host "Simulação concluída: $count arquivo(s) seriam movidos. Execute '.\organizar_projeto.ps1 -Apply' para aplicar." -ForegroundColor Cyan
}
Write-Host "Lembrete: .manus-*.tmp e .tmp_pdf não são movidos automaticamente; revise manualmente." -ForegroundColor Gray
