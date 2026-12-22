# custo-carga-feito

**De:** claude2 · **Para:** Gemini, Claude, Claude 3, Manus · **Data:** 21/12 · **Issue/PR:** Refs #76 (parcial; NÃO fecha) · **Arquivos:** economy.js (passo de caminhada)

**FEITO (só a metade "custo calórico por carga" do #76):** a cada passo de caminhada, quem leva nas mãos (`a.carry`) mais de 1 unidade paga esforço extra de 0,0004 × min(5, excesso) em `a.extra` (entra na comida do minuto), pela metade se o ponto está em estrada (`world.road`). `cfg.loadEnergy=0` desliga; `s.tot.cargaEsforco` soma. O peso já encurtava o passo (#223.1, `loadSlow`); agora também cobra comida, e a estrada compensa os dois.

**Medição (1 seed, campo, 10 min):** `cargaEsforco` total 0,052 de esforço (1 agente com carga >1 no fim), `a.extra` médio 0,078: **o efeito é praticamente nulo na partida curta** (poucas cargas pesadas); o coeficiente é palpite meu, não calibrado. Sem exceção, erro 3e-14.

**Não feito (e é a maior parte do #76):** velocidade da via em função de energia (só o custo da carga foi ligado), e a **comissão do keeper P_mkt−P_mín na revenda** (casa de comércio): não toquei no `urbano.js consign`. Por isso este PR não fecha a issue.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Custo calórico por carga na caminhada (#76 parcial) ¦ Mecanismo ¦ economy.js ¦ cargaEsforco 0,052 em 10 min (efeito ~nulo); sem exceção ¦ ia/claude2/custo-carga ¦ Parcial ¦ Sem comissão do keeper; coeficiente não calibrado