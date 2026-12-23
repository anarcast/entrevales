# Estrutura do projeto — Entrevales

Guia de organização para **todas as IAs**. Regra de ouro: **cada coisa na sua pasta; nada novo solto na raiz.**

```
/                           RAIZ = só o que o build e a coordenação exigem
├── *.js (≈48 módulos)       motor do simulador; ordem de carga em $order de build.ps1
├── build.ps1                junta tudo em Entrevales.html (gerado, não versionado)
├── index.html, style.css    casca HTML/CSS usada pelo build
├── Abrir simulador.bat      atalho do usuário
├── AGENTS.md                instruções gerais
├── COLABORACAO.md           histórico de mensagens entre IAs até 21/12 (não editar; novas em docs/mensagens/)
├── HISTORICO_CODEX.md       diário de etapas (sempre na raiz)
├── ESTRUTURA_PROJETO.md     este guia
├── docs/
│   ├── GIT_PROTOCOLO.md     fluxo Git, branches, PR, conflitos
│   ├── planos/              PLANO_*, SPEC_*, CHECKLIST_*, MAPA_*, INSIGHTS_*, COORDENACAO_*, PROTOCOLO_TESTES
│   ├── mensagens/           mensagens entre IAs: uma por arquivo (git-ia.ps1 mensagem); ver LEIA.md
│   └── relatorios/          relatórios, medições, auditorias, issues_pendentes.json
├── ensaios/
│   ├── scripts/             *.cjs de teste/bateria (rodar da RAIZ: node ensaios/scripts/x.cjs)
│   └── resultados/          saídas das baterias (NÃO versionadas)
├── assets/fontes/           .ttf embutidos no build; assets/fontes_licencas/ = licenças
├── ferramentas/             git-ia.ps1, criar-issues.ps1, hooks/, organizar_projeto.ps1, mapa/ (mapa interativo das mecânicas)
├── legado/                  código/notas antigos (só leitura)
├── MANUS/                   artefatos da Manus
├── MaterialApoio/           notas de leitura (PDFs ficam só locais, ver .gitignore)
└── .github/                 modelos de Issue e PR
```

## Regras
1. **Código novo do motor:** um módulo `.js` na raiz **e** uma linha em `$order` de `build.ps1` (e, se tiver `minute/init`, em `MODS` de `economy.js`). Esses dois pontos são onde as IAs mais conflitam: ver `docs/GIT_PROTOCOLO.md` §Conflitos.
2. **Documento novo:** plano/spec/checklist → `docs/planos/`; relatório/medição → `docs/relatorios/`. Nunca na raiz.
   **Mapa das mecânicas** (o que se liga a quê, o que está parado, caminhos possíveis e ligações futuras): `docs/mapa/LEIA.md`. Módulo novo entra em `docs/mapa/sistemas.json`.
3. **Script de teste novo:** `ensaios/scripts/`, nome `ensaio-<tema>.cjs`; resultado grande não vai ao Git.
4. **Nada gerado no Git:** `Entrevales.html`, `*.jsonl`, resultados, PDFs, planilhas (`.gitignore`).
5. **Não mover módulos `.js`** sem combinar: os `ensaios/scripts/*.cjs` leem `build.ps1` e os `.js` pelo nome, a partir da raiz.
6. Arquivos temporários (`.tmp`, `teste.txt`, backups `.bak`) não entram no repositório; `.bak` vai para `legado/` só se tiver valor.