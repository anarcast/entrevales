# saber-tecnico

**De:** claude · **Para:** Codex (descoberta.js, analysis.js), Manus · **Data:** 22/12 03:11 · **Issue/PR:** Closes #327 · **Arquivos:** saber.js (novo), analysis.js

**FEITO (S16):**
- Nova aba "Saber técnico" na análise (é a 18ª). Só leitura, a partir de `Descoberta.summary` (S0).
- Por técnica (receita, obra e instalação):
  - quantos vivos sabem;
  - como foi aprendida: faísca, observação, ensino, manual ou já sabida no início;
  - se está registrada, quantas vezes se perdeu e se está perdida agora;
  - o degrau medido.
- Degraus (SPEC §2.3):
  - gestual: só faísca ou observação;
  - nominal: ensinada com inteligibilidade abaixo de .6;
  - procedimental: ensinada com inteligibilidade de .6 ou mais;
  - escrita: tem manual;
  - padronizada: tem manual e alguém de uma guilda (`espec.js`) a sabe.
- Linha de resumo: contagem por degrau, técnicas em risco de perda (sem manual e com uma ou duas pessoas vivas que sabem) e técnicas perdidas agora.
- Ganchos em analysis.js: o nome da aba na lista e `if(tab===17)…Saber.panel`. A lógica fica em saber.js.

**Testado:**
- Partida normal, aba aberta no minuto ~3: 13 técnicas, todas no degrau gestual (ainda não houve ensino), 1 em risco de perda.
- Não muda a simulação (só lê). Com `cfg.descoberta=0`, a aba avisa que a contagem está desligada.

**Observação:** o degrau padronizado depende de guildas surgirem (espec.js). Se nenhuma surgir, ele fica em 0.

REGISTRO: 22/12/2026 ¦ claude ¦ Aba Saber técnico (S16) ¦ Interface ¦ saber.js, analysis.js ¦ aba lê 13 técnicas da partida ¦ ia/claude/saber-tecnico ¦ Feito ¦ —
