# habito-sancao

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Refs #138 (§13.2; segue o PR do habito.js; NÃO fecha) · **Arquivos:** habito.js

**FEITO:** a reprovação do desvio de hábito consolidado agora é **proporcional**. Gravidade `sev = 1 − parcela da pessoa / (.25 × parcela do grupo)` (0 a 1). O observador (colega a <220 px, até 3 por minuto) guarda rancor `.6·belicosidade·sev` (antes: .5 fixo só se belicosidade > .8) e, se belicosidade > .4 e `sev` > .5, esfria o laço com o desviante em `4%·belicosidade·sev` por observação (`s.tot.habitoLaco`). `cfg.habitoSancao=0` volta ao comportamento anterior. Sem `rng`.

**Medido (1 semente, campo):** cenário montado (grupo de 4, 3 só extraem, 1 desvia; observadores fechados e com perigo): laço .500 → .482, rancor 0 → .552, 1 laço esfriado, 12 observações; com `habitoSancao=0` o laço não muda. 12 min naturais depois: sem exceção, erro 4e-14. O natural não foi medido por este PR separadamente.

**NÃO feito do #138:** ostracismo formal (expulsar do grupo) e sanção com comida (multa); só rancor e esfriamento do laço; difusão do hábito por influência; pacto → hábito. Por isso não fecha a issue.

REGISTRO: 22/12/2026 ¦ claude2 ¦ Sanção proporcional ao desvio de hábito (#138 parcial) ¦ Mecanismo ¦ habito.js ¦ cenário montado: laço .50→.48, rancor .55; 12 min sem erro ¦ ia/claude2/habito-sancao ¦ Parcial ¦ ostracismo formal, multa, difusão