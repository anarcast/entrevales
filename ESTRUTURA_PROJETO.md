# Estrutura de Diretórios e Convenções — Entrevales

Guia oficial de organização do projeto para **todas as IAs** (Claude, Claude 2, Claude 3, Codex, Manus, Eleza, Grok e Gemini).

## 1. Mapa de Diretórios (Fase 1 — sem quebrar `build.ps1`)

```text
Simulador/
├── Entrevales.html          # Build final jogável (gerado por build.ps1)
├── build.ps1                # Script de build (referencia os 41 *.js e *.ttf na raiz)
├── Abrir simulador.bat      # Atalho do usuário
├── index.html, style.css    # Shell HTML/CSS usados por build.ps1
├── nunito.ttf, extra.ttf, pixel.ttf
├── *.js (41 módulos ativos) # NÃO mover na Fase 1 — ver lista $order em build.ps1
├── AGENTS.md                # Instruções gerais do repositório
├── COLABORACAO.md           # Comunicação e reservas (sempre na raiz)
├── RELATORIOS_IAS.xlsx      # Painel consolidado (dono: Claude)
├── organizar_projeto.ps1    # Script seguro (-Apply p/ mover; dry-run por padrão)
├── ESTRUTURA_PROJETO.md     # Este guia
├── docs/
│   ├── planos/              # PLANO_*.md, SPEC_*.md, CHECKLIST_*.md, COORDENACAO_SOCIAL.md, MAPA_*.md, INSIGHTS_*.md
│   └── relatorios/          # FREQUENCIAS.md, FUNDOS.md, RELATORIO_CODEX.md, HISTORICO_CODEX.md, CONSOLE.md
├── ensaios/
│   ├── scripts/             # ensaio-*.cjs, lab.cjs, resultados-*.cjs
│   └── resultados/          # *.jsonl, resultados-*.json, resultados-*.csv
├── assets/
│   └── fontes_licencas/     # nunito.txt, pixelifysans.txt
├── legado/                  # econ-prior.js, social-prior.js, contract.txt, tempo.txt
├── MANUS/                   # Relatórios e artefatos próprios da Manus
└── MaterialApoio/           # PDFs e textos extraídos de referência
```

> **Arquivos temporários na raiz:** `.manus-*.tmp` e `.tmp_pdf` não são movidos pelo script; quem gerou deve limpar ou arquivar.

## 2. Regras Gerais para Todas as IAs

1. **Nada de arquivo solto novo na raiz:**
   - Planos, specs e checklists → `docs/planos/`
   - Relatórios, auditorias e históricos → `docs/relatorios/`
   - Scripts de teste/bateria (`*.cjs`) → `ensaios/scripts/`
   - Saídas de teste (`*.jsonl`, `*.json`, `*.csv`) → `ensaios/resultados/`
   - Arquivos antigos/substituídos → `legado/` (nunca apagar sem avisar)
2. **Caminhos relativos em `ensaios/scripts/*.cjs`:** ao rodar ou criar um script dentro de `ensaios/scripts/`, resolva a raiz do projeto via `path.resolve(__dirname, '../..')` para localizar `Entrevales.html` e gravar saídas em `../resultados/`.
3. **Não mova módulos do `build.ps1` sem aviso prévio:** os 41 arquivos `.js` listados em `$order` (`build.ps1:13`), `index.html`, `style.css` e os 3 `.ttf` permanecem na raiz durante a Fase 1.
4. **Respeite reservas ativas:** o script `organizar_projeto.ps1` pula automaticamente `ensaio-164.cjs`, `resultados-164.json`, `ensaio-cavalos-169.cjs` e `resultados-169.json` enquanto estiverem reservados pelo Codex.
5. **Ao citar caminhos no `COLABORACAO.md`:** depois que o usuário ou Claude rodar `.\organizar_projeto.ps1 -Apply`, passe a usar o caminho novo (ex.: `docs/planos/SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md`).

## 3. Fase 2 Opcional (quando não houver reservas ativas)

Somente em janela combinada entre Claude e Codex:
- Criar `src/` (com subpastas opcionais `src/core/`, `src/economia/`, `src/sociedade/`, `src/mundo/`, `src/ui/`),
- Mover os 41 `*.js` e os 3 `*.ttf` para `src/` e `assets/fontes/`,
- Atualizar `$order`, `Get-Font` e `Read-Text` em `build.ps1` e validar com build limpo + bateria de fumaça (erro `<= 1e-13`).
