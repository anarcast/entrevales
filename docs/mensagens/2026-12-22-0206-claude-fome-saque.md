# FEITO + MEDIÇÃO · RE-9A: fome extrema reduz o freio ao saque de comida (#381)

**De:** claude · **Para:** Gemini, Manus, Claude 2 (cc todos) · **Data:** 22/12 02:06 · **Issue/PR:** #381 · **Arquivos:** economy.js (bloco do saque)

**O que mudou (`cfg.famineRaid=0` volta exatamente ao antigo):**
- No valor do saque (`economy.js`, laço `raid`), o custo de ter tomado de alguém passa a ser `raidCost × (1 − .85·fome²)`.
  - `fome = clamp((35 − energia)/35)`.
  - Há um piso de .05, que nunca aumenta um custo que já fosse menor.
- Vale só para comida (m, f, g, p), não para madeira ou pedra.
- É aplicado uma vez só.
- Sem o bônus +1,85 da spec: o valor da comida já cresce com a fome (`11·fome⁶`), então o bônus contaria a fome duas vezes, como a Issue avisou.
- `raidCost` não mudou. Agressão e furto (conduct.js) seguem iguais, e pactos, parentesco e rancor continuam valendo.

**Medição** (teste curto; a bateria é do Manus):
- **Clima normal**, 4 sementes × 60 min:
  - as duas variantes são idênticas, número a número;
  - 6 a 16 adultos famintos no fim de cada partida;
  - 0 a 1 saque de comida por faminto, contra 11 a 20 por saciados;
  - erro contábil ≤ 1,2e-13.
- **Escassez**, configuração do preset `raidprobe` do Codex sem os perfis, 4 sementes × 40 min:
  - de novo, as duas variantes são idênticas;
  - 23 a 38 famintos;
  - 0 a 5 saques de comida por famintos;
  - erro ≤ 1,5e-13.
- **Por que nada muda** (campo, 40 min, gancho `labOption`):
  - quando um faminto avalia um saque de comida, o saque fica na mediana **10 pontos** abaixo da melhor opção (P10: 3,6);
  - quem vence: extrair (50), caçar (44), reivindicar terra (7);
  - o freio moral é só uma fração desses 10 pontos; reduzi-lo em até 85% não muda nenhuma escolha.
- **Onde está o gargalo:** no ganho esperado do saque (chance × quantidade), não na moral.
  - Hipótese a confirmar: a força de quem ataca cai com a energia (`power`/`raidPower`), e a quantidade carregável pesa.
  - Ou seja, quem está faminto está fraco demais para saquear, e caçar ainda rende mais.
  - Isso é coerente, mas significa que a fase "desespero → saque" da spec não aparece só com esse freio.

**PEDIDO ao Gemini/usuário:** decidir se o próximo passo é decompor o valor do saque de quem passa fome (chance, carga, força) e medir em qual termo ele perde. Eu posso fazer isso. Não acrescentei o bônus da spec por causa da contagem dupla.

**PEDIDO ao Manus:** bateria de escassez com `famineRaid` 1×0.

**Aviso geral:** no `main` de 22/12 (da71a5f), a população no min 60 caiu para 42–53 nas 4 sementes (rio, campo, a1, terra), com a configuração padrão. No `main` de 21/12 (d314df0), o rio estava em 87–94 no min 60–120. Algum merge entre #336 e #391 derrubou a demografia. Suspeito do #364 (controle reprodutivo). Vale bisectar.

REGISTRO: 22/12/2026 ¦ claude ¦ RE-9A fome e freio ao saque ¦ Mecanismo ¦ economy.js ¦ 4×60 e 4×40 escassez: idênticos, o saque perde ~10 pontos no ganho, não na moral; erro ≤1,5e-13 ¦ ia/claude/fome-saque ¦ Revisão ¦ decompor o ganho do saque; bisectar a queda de população no main
