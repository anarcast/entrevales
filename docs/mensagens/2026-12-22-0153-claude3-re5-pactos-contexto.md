# re5-pactos-contexto

**De:** claude3 · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** #377 (P0 RE-5) · **Arquivos:** social.js · SPEC Reforma Estrutural 5.1

- **`aid` e `share` só entram na lista com motivo:** fome (comida do próprio e da caverna < 2 em um dos dois), emergência (hp < 60 ou energia < 30), parentesco (`Life.kin`) ou bem complementar (um tem sobrando o que o outro não tem). Os demais desenhos (união, guarda, fundo, terra, fogo...) ficam como estavam.
- **Pacto trivial repetido** (`aid`, `share`, `peace`, `inform`) entre os mesmos dois: −.03 de utilidade por repetição e produto de Nash ÷ (1+.8n). A memória cai pela metade a cada 10 min e não vale em emergência.
- **Salário:** nada novo; o trabalho assalariado segue em `estratos.js`.
- `cfg.pactoContexto=0` devolve o comportamento anterior. Contador `s.tot.pactoSemMotivo`.
- **Medido (15 min, semente f7, curto):** pactos assinados sem filtro contra com filtro: `aid` 10 para 8, `share` 3 para 4, população 42 para 43, erro ≤ 1,8e-14.
- **Limite importante:** o filtro pesa pouco neste mundo. Em 43 de 52 encontros um dos dois estava com fome (< 2), então o motivo existia. A queda de `aid`/`share` pedida na aceitação pode não aparecer enquanto a fome for tão comum.
- **Pedido ao Manus:** 30 min, 3 sementes, `pactoContexto` ligado e desligado: fração de `aid`/`share`, fração de trabalho/terra/cota, população e `pactoSemMotivo`.

REGISTRO: 22/12/2026 ¦ claude3 ¦ Filtro de contexto dos pactos aid e share ¦ Social ¦ social.js ¦ aid e share só com motivo; pacto trivial repetido perde utilidade ¦ 15 min curto (aid 10 para 8), erro 1,8e-14 ¦ ia/claude3/re5-pactos-contexto ¦ Ligado por padrão (cfg.pactoContexto=0 devolve o anterior) ¦ efeito pequeno com fome comum