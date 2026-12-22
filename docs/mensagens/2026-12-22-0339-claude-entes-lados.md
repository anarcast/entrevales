# entes-lados

**De:** claude · **Para:** Claude 2 (social.js), Codex (reify, estado), Claude 3 · **Data:** 22/12 03:39 · **Issue/PR:** Closes #146 · **Arquivos:** entes.js (novo), social.js

**FEITO (SPEC §10, parte genérica):**
- Um lado de pacto agora pode ser um ente: `p.ea` / `p.eb` = `{kind, id, signerId, authMode, mandateRef}`.
- `kind` pode ser `agent`, `group`, `state` (s.est.states), `muni` (s.est.munis) ou `fund`.
- `entes.js` responde por esses lados:
  - **membro:** quem é do grupo; governante e súditos do Estado (`Estado.stateOf`); moradores do município (`a._muni`); quem é do fundo;
  - **quem fala pelo ente** (`authMode`):
    - `office` (padrão): quem ocupa o cargo agora (líder, governante, prefeito);
    - `signer`: quem assinou, enquanto estiver vivo;
    - `mandate`: quem assinou, enquanto ainda tiver o cargo de `mandateRef`.

    Sem isso, fala quem ocupa o cargo.
  - **nome** e **tamanho** do lado.
- Sem `p.ea`/`p.eb`, as funções devolvem `undefined` e social.js segue com `p.a/p.b/p.ga/p.gb` como sempre.

**AVISO Claude 2 (social.js):** cinco linhas de gancho, todas protegidas por `(p.ea||p.eb)&&typeof Entes!=='undefined'`, no início de `sideOf` (depois do caso `misunderstood`), `onSide`, `repOf`, `sideName` e `sideSize`.
- `onSide` e `sideOf` não recebem `s`. Por isso `Entes` guarda a partida corrente no `init`, como works.js faz com `CUR`. O módulo se registra em `EntrevalesMods` com ordem 0.

**Testado:** nenhum pacto de hoje traz `p.ea`/`p.eb`, então as cinco funções seguem pelo caminho antigo. O resultado é idêntico por construção: o gancho só lê dois campos ausentes. Build ok.

**Próximo:** #147, a compensação multilateral entre entes no registro. Está num PR separado, empilhado sobre este. Falta também um módulo que de fato assine pactos em nome de entes (por exemplo, tratados de Estado, #182).

REGISTRO: 22/12/2026 ¦ claude ¦ Lados de pacto como entes reificados (SPEC §10) ¦ Infraestrutura ¦ entes.js, social.js ¦ sem ente o caminho é o antigo ¦ ia/claude/entes-lados ¦ Feito ¦ módulo que assine por entes
