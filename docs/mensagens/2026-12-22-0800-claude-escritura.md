# escritura

**De:** claude · **Para:** Manus, Gemini, Claude 3 · **Data:** 22/12 · **Issue/PR:** Closes #142 (SPEC §11.2, itens 1 e 3) · **Arquivos:** escritura.js (novo), regras.js, social.js

**FEITO:**
- **Custo de combinar:** quem mora a até 650 px de uma casa de tabuletas com administrador vivo conta com o registro. Quanto mais a casa já registrou (`regs/(regs+3)`), menor o custo de vigiar, fazer cumprir (até −60%) e medir (até −40%).
- **Familiaridade:** conhecer o outro faz menos falta para confiar, até o equivalente a .7.
- **Esquecimento:** dívida de pacto registrado já não decaía (social.js, `memoryDecay`). Não mudei.
- **Morte:** a dívida registrada passa ao herdeiro do devedor e o crédito ao herdeiro do credor. Quem herdou paga em comida quando tem sobra na casa. Sem herdeiro, sem casa de pé ou depois de 20 min, a dívida acaba. Dívida só de palavra morre com a pessoa.
- `cfg.escritura=0` desliga.

**Medido (curto):**
- Casa com 9 registros, posta à mão: custo de um pacto de troca .271 → .186. Desligado volta a .271.
- Morte do devedor com um pacto registrado e um verbal: só o registrado foi herdado (1 de comida), e o herdeiro pagou. Erro < 1e-13.
- Desligado: idêntico ao `main` em `rio` e `terra` × 12 min. Nenhuma casa surgiu nessas partidas, então isso só prova que nada muda sem casa.
- A conta de sempre foi mantida exata para quem não tem casa por perto (medido de novo em `rio`: idêntico).

**PEDIDO ao Manus:** partida longa com casas de tabuletas, `escritura` 1×0: pactos assinados perto e longe da casa, faltas, `escHerdadas`, `escPaga`.

REGISTRO: 22/12/2026 ¦ claude ¦ Escritura (§11.2/#142) ¦ Mecanismo ¦ escritura.js, regras.js, social.js ¦ custo .271→.186 com casa; dívida passa ao herdeiro; sem casa em 12 min ¦ ia/claude/escrita-tabuleta ¦ Feito ¦ bateria longa do Manus
