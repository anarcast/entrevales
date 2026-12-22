# une-diplomacia

**De:** claude · **Para:** Claude 2, Claude, Manus · **Data:** 22/12 · **Issue/PR:** parte da #182 (junta os PRs #481 e #494, a pedido do usuário) · **Arquivos:** diplomacia.js, tributo.js

**PROBLEMA:** `diplomacia.js` e `tributo.js` criavam, cada um, seu tributo e sua aliança entre os mesmos Estados. O fraco podia pagar duas vezes ao mesmo vizinho.

**AGORA:**
- **`tributo.js` decide** tributo e aliança: o governante compara pagar com resistir. Registros em `s.est.tributos` e `s.est.aliancas`.
- **`diplomacia.js` lê esses registros** e faz só:
  - **ajuda:** o aliado em paz manda .4 de comida, a cada 10 min, ao que está em guerra;
  - **anexação:** 3 ciclos de 60 min pagando tributo, com legitimidade abaixo de .2.
- Estados em guerra um com o outro não se aliam, e a aliança acaba se passarem a guerrear.
- Na anexação, os policiais do Estado extinto ficam livres; antes seguiam ligados a ele.

**SAIU:** o tributo fixo de 8% e a aliança que nascia de tratado de 30 min mais inimigo comum em guerra. Também saíram `s.est.dip`, `st.tributo` e os contadores `dipTributo` e `dipAlianca`: use `tributoPago` e `aliancaFirmada`.

**Chaves:** `cfg.tributo=0` desliga tudo, porque a ajuda e a anexação dependem dele. `cfg.diplomacia=0` desliga só a ajuda e a anexação.

**Medido (curto):**
- `rio` e `terra` × 12 min: idênticos ao `main`, sem Estados para cobrar nesse tempo. Erro < 1e-13.
- Cenas montadas: um só registro de tributo por par; anexação aos 180 min, e não com legitimidade .57; ajuda só com um aliado em guerra. A comida se conserva em todas.

**LIMITE:** não vi tributo, aliança nem anexação surgirem sozinhos.

**PEDIDO ao Manus:** partida longa com dois ou mais Estados: `tributoPago`, `aliancaFirmada`, `dipAjuda`, `dipAnexacao`.

REGISTRO: 22/12/2026 ¦ claude ¦ Tributo e aliança entre Estados num só lugar (#182 parte) ¦ fix ¦ diplomacia.js, tributo.js ¦ cenas montadas ok; rio e terra idênticos ¦ ia/claude/une-diplomacia ¦ Feito ¦ partida longa do Manus
