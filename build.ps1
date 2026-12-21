# Junta fontes, estilos e scripts em um único arquivo jogável: Entrevales.html
param([switch]$Open)
$ErrorActionPreference = 'Stop'
$dir = $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding $false
function Read-Text($name) { [IO.File]::ReadAllText((Join-Path $dir $name), [Text.Encoding]::UTF8) }
function Get-Font($name) { [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $dir $name))) }

$fonts = "@font-face{font-family:Nunito;src:url(data:font/ttf;base64,$(Get-Font 'assets/fontes/nunito.ttf')) format('truetype');font-weight:200 700;font-display:swap}" +
         "@font-face{font-family:Nunito;src:url(data:font/ttf;base64,$(Get-Font 'assets/fontes/extra.ttf')) format('truetype');font-weight:800 1000;font-display:swap}" +
         "@font-face{font-family:Pixel;src:url(data:font/ttf;base64,$(Get-Font 'assets/fontes/pixel.ttf')) format('truetype');font-display:swap}"

$order = 'sprites.js','props.js','art.js','world.js','nature.js','life.js','social.js','conduct.js','polity.js','lang.js','cond.js','technic.js','climate.js','agro.js','health.js','cuisine.js','works.js','claims.js','lands.js','planejamento.js','registro.js','estado.js','exercito.js','fogueiras.js','agua.js','urbano.js','cavalaria.js','ferraria.js','pluviometro.js','genome.js','regras.js','oficios.js','estratos.js','reify.js','knowledge.js','moral.js','relig.js','ideology.js','conselhos.js','marcos.js','economy.js','analysis.js','editor.js','guide.js','bancada.js','laboratorio.js','bateria.js','app.js'
$app = ($order | Where-Object { Test-Path (Join-Path $dir $_) } | ForEach-Object { "/* ---- $_ ---- */`n" + (Read-Text $_) }) -join ";`n"
$app = $app.Replace('</script', '<\/script')
# Módulos novos (docs/GIT_PROTOCOLO.md §7): todo .js da raiz fora de $order (menos *-prior.js) entra sozinho, em ordem alfabética,
# logo antes do economy.js. Assim um módulo novo não precisa editar a linha $order, que era a fonte de conflito entre PRs.
$extras = @(Get-ChildItem -Path $dir -Filter *.js -File | Where-Object { $order -notcontains $_.Name -and $_.Name -notlike '*-prior.js' } | Sort-Object Name | ForEach-Object Name)
if ($extras.Count) { $i = [array]::IndexOf($order, 'economy.js'); $order = @($order[0..($i-1)]) + $extras + @($order[$i..($order.Count-1)]); Write-Host "Modulos fora de `$order (auto): $($extras -join ', ')" }
if ($extras.Count) { $app = ($order | Where-Object { Test-Path (Join-Path $dir $_) } | ForEach-Object { "/* ---- $_ ---- */`n" + (Read-Text $_) }) -join ";`n"; $app = $app.Replace('</script', '<\/script') }

$html = (Read-Text 'index.html').Replace('/*FONTS*/', $fonts).Replace('/*CSS*/', (Read-Text 'style.css')).Replace('/*APP*/', $app)
$out = Join-Path $dir 'Entrevales.html'
[IO.File]::WriteAllText($out, $html, $utf8)
Write-Host "Gerado: $out ($([math]::Round((Get-Item $out).Length/1KB)) KB)"
if ($Open) { Start-Process $out }
