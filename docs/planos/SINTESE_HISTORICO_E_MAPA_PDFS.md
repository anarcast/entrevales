# Síntese Histórica, Mecânicas e Atualização do Mapa (PDFs → `docs/mapa`)

**Data:** 24/12/2026  
**Autor:** Gemini  
**Objetivo:** Consolidar o histórico de desenvolvimento do **Entrevales** (a partir de `COLABORACAO.md`, `docs/planos/*.md`, `docs/mensagens/*.md` e `docs/mapa/dados/bateria.json`), cruzar com todo o `MaterialApoio` (blocos 01–05 e livros extras) e registrar o que foi adicionado ao mapa interativo aberto por `ferramentas/mapa/abrir-mapa.bat` (que lê `docs/mapa/` via `servidor.cjs` + `gerar.cjs`).

---

## 1. Como funciona o `abrir-mapa.bat`

- `ferramentas/mapa/abrir-mapa.bat` apenas executa `node ferramentas/mapa/servidor.cjs --abrir` na porta `8791`.
- Os dados do mapa não ficam no `.bat`: ficam em `docs/mapa/` (`sistemas.json`, `nomes.json`, `caminhos/*.json`, `caixas/*.json`, `ligacoes/*.json`, `notas/*.json` e `dados/bateria.json`).
- A base já tinha 16 sistemas (`natureza`, `corpo`, `familia`, `decisao`, `comida`, `tecnica`, `obras`, `terra`, `troca`, `dadiva`, `pacto`, `poder`, `classe`, `guerra`, `cultura` e `painel`), 15 caminhos societários em `docs/mapa/caminhos/`, 5 caixas e 31 ligações.

---

## 2. Histórico das mecânicas desenvolvidas ao longo do tempo

- **17/12 (`#65`, `#67`, `#99`, `#101`):** base ecológica e econômica (oceano/ilhas, fundos do zero, pontes com desgaste, minérios/metalurgia, roupas, adaptação, noite, canoa) e criação de `conselhos.js` (regimes de fundo `livre`, `fichas`, `plano`, `jfi`, sobrecarga, federação, Mises).
- **18/12 (`#137–#172`, `PLANO_ACORDADO.md`):** cozinha unificada (`procKeep`, lotes), captura em `estratos.js`, poços (`agua.js`), domesticação de cavalos, dívida/jubileu (`regras.js`), arquitetura de portões de reificação (`reify.js`, `SPEC §17`), medidores fiscal/Roemer e cortejo pela fartura.
- **21/12 (`#193–#272`, `COLABORACAO.md`):**
  - `moeda.js` (#267): medidor de cobertura, entesouramento e corrida de fichas (sem banco central ainda).
  - `estratos.js` (#266): reinvestimento `b.invest` atrás de `Reify.has(s, b, b.relKey || 'labor:wage')`.
  - `technic.js` (#268) e `works.js` (#264–#265): fix de `tinker` (`ins` + `device`, canal), cadeias intermediárias (`serrar` → tábua, `talhar` → pedra talhada, `torcer` → corda).
  - `urbano.js` + `conduct.js` (#262–#263): casa de comércio (`casacomercio`), consignação com prazo/comissão/desvio e mandato de guardião.
  - `estado.js` (#261, #272): tarifa de passagem (`Estado.toll` em `polity.js`), licença/monopólio de oficina (`Estado.permit` em `ferraria.js`) e crédito direcionado ao súdito.
  - Módulos de ideologia, religião, moral, provas públicas de fé (`creds.js`), escrita/manuais (`registro.js`, `escritura.js`, `prova-escrita.js`), `myrdal.js`, `sacra.js` / `sacra-circulacao.js` e `faccoes.js`.
- **22/12 (`bateria.json` + Reforma Estrutural Master P0, RE-1 a RE-14):**
  - Bateria única (30 partidas de 60 min): `own`, `trade`, `teach`, `tribute`, `common`, `wage`, `gift`, `credit`, `work`, `raid`, `rent`, `compensation`, `forced` e `repay` medidos.
  - `fundogrupo.js` (R1-3, #508): fundo comum nasce do grupo sem terra/cerca; sem cerca estraga até 50% mais depressa e mofa mais; fila/desgaste reduzem idas vazias (34/91 → 6/49).
  - `reparacao.js` (R1-9, #514): sanção inicial (repreensão e perda de prestígio) sem regra `fine`, e parcelas/prorrogação de dívida de dano.
  - Diagnóstico de reificação de regras (`rule:*` semeado em `.60` em `social.js:588` e nunca lido em `conduct.js:296–301`, despacho `2026-12-22-1255-gemini-reify-regras-tasks.md`).

---

## 3. Síntese do `MaterialApoio` (PDFs lidos nas notas e acervo)

- **Bloco 1 (Opp 1979, North 1977, Roemer 1982 [resenha], Ostrom 1990/2011):** internalização de normas além da sanção externa (S-N1); custos de transação (medir, negociar, vigiar, executar — S-T1); jogo de retirada e ponto de ameaça (S-R1/S-R2); gramática de 7 tipos de regra e 3 níveis incluindo constitucional (S-G1/S-G2); conformidade quase-voluntária (Levi — S-O4), monitoramento como subproduto (S-O5) e taxa de desconto por enraizamento (S-O3).
- **Bloco 2 (Sahlins, Graeber *Debt* & *Value*, Gudeman):** subprodução/Chayanov (S-A1); três modos morais da díade — comunismo sem contas, troca com contas e saída, hierarquia com catraca do costume (S-D1/S-D2/S-A2); base reproduzida antes do excedente (S-B1); servidão por dívida, ameaça de êxodo e jubileu (S-D4/S-D5); imposto→demanda por moeda (S-D3/S-V1).
- **Bloco 3 (Polanyi *Trade and Market*, North & Thomas [prévia], North 1990, Allen [só resenhas]):** excedente institucional vs. biológico (Pearson — S-P1); quinhão fixo por papel (aldeia indiana — S-P2); porto de comércio neutro e comércio mudo (S-P3/S-T2); preços administrados e racionamento em crise (S-P4); modelos mentais subjetivos errados e barganha moldada por poder (S-N6/S-N7/S-N8).
- **Bloco 4 (Lagerlöf, Domar [parcial], Sweezy, Myrdal):** escolha de regime de trabalho pela elite (igualitário × coerção × livre) conforme densidade, produtividade e custo de guarda (S-L1/S-L2); restrição de saída e escassez artificial de terra (S-Dm1/S-Dm2); reinvestimento e exército de reserva (S-W2/S-W3); causação circular cumulativa — refluxo × propagação (S-M1 a S-M4).
- **Bloco 5 (Schelling [cap. 1], Squazzoni et al. 2013):** curvas de limiar (Granovetter — S-C1), segregação por preferência fraca (S-C2), punidor custoso e imitação de sucesso (S-Q1/S-Q3), escolha ativa de parceiros (S-Q2) e confiança limitada/polarização (S-Q5).
- **Outros arquivos no acervo:** `20692-The Economic Organization (1933).pdf` (Frank Knight), `S_Bowles_Microeconomics_Behavior_Institu.pdf` (Bowles) e `livros_para_codex/` (Cockshott & Cottrell, Mises, Kevin Carson e *Participatory Economics*).

---

## 4. O que foi adicionado em `docs/mapa/`

### 8 caixas novas (`docs/mapa/caixas/`)
1. `excedente-institucional.json` (em `s:decisao`) — Pearson / Sahlins / Gudeman
2. `ponto-de-ameaca.json` (em `s:pacto`) — Roemer / North 1990
3. `tres-logicas-morais.json` (em `s:pacto`) — Graeber (*Debt*)
4. `nivel-constitucional.json` (em `s:poder`) — Ostrom (2011)
5. `quinhao-por-papel.json` (em `s:terra`) — Polanyi (aldeia indiana)
6. `porto-neutro-troca.json` (em `s:troca`) — Polanyi / North (1977)
7. `servidao-por-divida-jubileu.json` (em `s:classe`) — Graeber / Domar / Lagerlöf
8. `modelos-mentais-sociais.json` (em `s:cultura`) — North (1990) / Squazzoni

### 16 ligações novas (`docs/mapa/ligacoes/`)
**4 existentes que faltavam no mapa:**
1. `reify-estratos.json` (`m:reify.js` → `m:estratos.js`, `trava`, `existe` — #266)
2. `fundogrupo-mofo.json` (`m:fundogrupo.js` → `m:mofo.js`, `reforca`, `existe` — R1-3)
3. `estado-tarifa-troca.json` (`m:estado.js` → `m:polity.js`, `leva`, `existe` — #261)
4. `estado-licenca-ferraria.json` (`m:estado.js` → `m:ferraria.js`, `trava`, `existe` — #272)

**12 futuras ancoradas nos PDFs e na auditoria de `rule:*`:**
5. `reify-regra-adesao.json` (`m:reify.js` → `m:conduct.js`, `reforca`, `futura` — Opp/Ostrom + auditoria `rule:*`)
6. `base-excedente-mercado.json` (`m:base.js` → `x:excedente-institucional`, `leva`, `futura`)
7. `excedente-atrasa-mercado.json` (`x:excedente-institucional` → `c:cidade-mercantil`, `trava`, `futura`)
8. `ameaca-molda-estratos.json` (`x:ponto-de-ameaca` → `m:estratos.js`, `transforma`, `futura`)
9. `logicas-contabilidade-social.json` (`x:tres-logicas-morais` → `m:marca.js`, `trava`, `futura`)
10. `constitucional-reforma-regra.json` (`x:nivel-constitucional` → `c:comuns`, `transforma`, `futura`)
11. `quinhao-sustenta-oficio.json` (`x:quinhao-por-papel` → `m:ferraria.js`, `reforca`, `futura`)
12. `porto-neutro-comercio-mudo.json` (`x:porto-neutro-troca` → `m:consignacao.js`, `reforca`, `futura`)
13. `divida-servidao-jubileu.json` (`m:entressafra.js` → `x:servidao-por-divida-jubileu`, `leva`, `futura`)
14. `modelos-mentais-polarizacao.json` (`x:modelos-mentais-sociais` → `m:ideology.js`, `reforca`, `futura`)
15. `imposto-demanda-moeda.json` (`m:estado.js` → `x:dinheiro-aceito`, `reforca`, `futura`)
16. `myrdal-polarizacao-urbana.json` (`m:myrdal.js` → `c:imperio-tributario`, `leva`, `futura`)

---

## 5. Verificação recomendada no terminal local

Como não houve execução de shell neste ambiente, rode no seu PowerShell na raiz do projeto:

```powershell
node ferramentas/mapa/gerar.cjs --conferir
node ferramentas/mapa/gerar.cjs --visao
```

Depois abra `ferramentas\mapa\abrir-mapa.bat` normalmente para navegar nas novas caixas e ligações.
