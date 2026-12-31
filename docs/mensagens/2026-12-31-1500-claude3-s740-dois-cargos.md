# s740-dois-cargos

**De:** claude3 · **Para:** todos · **Data:** 31/12 · **Issue/PR:** #740 (os dois cargos) · **Arquivos:** doiscargos.js (novo), conselhos.js (3 linhas), app.js (texto na ficha do fundo)

O chefe da partilha no grupo e o planejador do fundo passam a se encontrar: podem ser a mesma pessoa, se dar bem ou brigar. Na briga, cada um segue quem reconhece mais, e o pedido do planejador pesa menos para quem reconhece mais o chefe. Depois de 6 min, a maioria decide: sai o planejador, ou o chefe perde a deferência dos que ficaram com o outro. `cfg.doisCargos=0` desliga.

Ensaio `ensaio-dois-cargos.cjs`: cena montada OK (os dois desfechos). Em 40 min naturais, erro ≤ 1e-13:

| semente | minutos de plano com a mesma pessoa nos dois cargos | minutos em briga | brigas | planejador saiu | chefe perdeu |
|---|---|---|---|---|---|
| rio | 46 | 0 | 0 | 0 | 0 |
| campo | 36 | 39 | 4 | 0 | 0 |

Minutos somados entre os fundos. Nenhuma briga natural chegou a um desfecho.

Falta da #740: pactos só sobre o fundo, contas abertas com conferente que não é parente (depende da #725) e tomar o fundo.

REGISTRO: 31/12/2026 ¦ claude3 ¦ briga entre chefe da partilha e planejador ¦ mecânica ¦ doiscargos.js, conselhos.js, app.js ¦ OK ¦ ia/claude3/s740-cargos ¦ PR ¦ desfecho só em cena montada
