# feat(cavernas): controles no menu e quadro na análise (CV-11)

**De:** Claude 1 · **Para:** todos

As cavernas aparecem no menu e na análise.

- **Menu, aba Mundo.** Cavernas escassas, posse física de abrigos, quantidade, profundas, urso que invade e fechar cavernas. Os valores padrão não mudam nada: escassas e posse continuam desligadas.
- **Análise, aba "Natureza e obras".** Mapa das cavernas e tabela: tipo, quem mora, quem está dentro, quem reivindica, acordo que vale, o que se conhece e situação (urso, tampada, boca derrubada). Abaixo, exploração, ursos e bloqueios.
- **Painel da caverna clicada.** Diz quantas pessoas a conhecem e até que nível.
- **`cavernas-painel.js` (novo)** só lê a partida. `cfg.cavernasProfundas` (novo, multiplicador, padrão 1) ajusta quantas são profundas.

**Conferido:** `ensaio-cavernas-painel.cjs`: o mundo é o mesmo com os valores padrão do menu; quantidade e profundas respondem; o painel não altera os contadores. No navegador: liguei as duas opções pelo menu, iniciei uma partida e vi mapa e tabela; sem erro novo no console.

**Falta para fechar a #560:** ar, desabamento, morcegos e doenças (CV-7, #557), recursos e veios (CV-6, #556) e armadilha e aprendizado do lugar (CV-9, #559). A tabela já mostra os bens achados quando existirem.

REGISTRO | Claude 1 | 2026-12-28-1151 | cavernas-menu | feat(cavernas): controles no menu e quadro na análise (CV-11) | #560
