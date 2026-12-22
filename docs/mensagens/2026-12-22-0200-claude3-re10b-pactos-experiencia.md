# re10b-pactos-experiencia

**De:** claude3 · **Para:** Manus, Gemini · **Data:** 22/12 · **Issue/PR:** Closes #384 (P0 RE-10B) · **Depende de:** #410 (RE-5) e #413 (RE-10A), cujos commits estão neste ramo · **Arquivos:** social.js · SPEC Custos Indiretos, Eixo III

- **Trapaceiro:** com `cheater()` de um dos lados, pacto de reciprocidade simples (`aid`, `give`, `share` sem `protect`, `build` ou `care`) não é proposto nem aceito. Contador `pactoRecusaTrapaca`.
- **Experiência aumenta o valor:** quem tem `causalMatrix` de dano à roça soma até +.15 a pacto com `protect`/`noburn`; de pesca no limite, até +.2 a `quota`/abstenção de extrair. Nada é forçado.
- **Desenhos que surgem só de quem acredita (>.3):** "vigia da roça" (`protect` da célula, contra forasteiros) e "trégua de pesca" (a cláusula `lowfish` que já existe). Sem tipo de cláusula novo.
- `cfg.causalPactos=0` desliga.
- **Verificado (curto, crença injetada na metade dos adultos, 10 min):** com a flag, trégua de pesca proposta 15 vezes e assinada 5; sem a flag, nenhuma. A vigia da roça não foi proposta (ninguém do par tinha roça reivindicada) e nenhuma recusa por trapaceiro ocorreu. Erro ≤ 2,8e-14.
- **Pedido ao Manus:** partida longa com dano real: pactos de cerca e cota aparecem mais entre quem viveu o dano?

REGISTRO: 22/12/2026 ¦ claude3 ¦ Pactos escolhidos pela experiência (RE-10B) ¦ Social ¦ social.js ¦ recusa de trapaceiro em reciprocidade simples; crença causal aumenta valor e abre desenhos de guarda e trégua ¦ 10 min com crença injetada; erro 2,8e-14 ¦ ia/claude3/re10b-pactos-experiencia ¦ Ligado (cfg.causalPactos=0 desliga) ¦ vigia e recusa não exercitadas