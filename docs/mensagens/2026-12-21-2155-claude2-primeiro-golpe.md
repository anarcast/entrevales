# primeiro-golpe

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #111 (completa o que faltava; **posso fechar após revisão: a issue pedia saque por excedente×fome, assimetria e 1º golpe letal; as duas primeiras já estavam em economy.js:911-919**) · **Arquivos:** economy.js

**FEITO:** no desfecho do `raid` contra um AGENTE, quando o saque dá certo e a vítima está presente, o golpe do atacante agora vale ×1,8 com lança ou ×1,4 sem, se a vítima está ISOLADA (nenhum colega do mesmo grupo a <160 px). Até aqui o golpe era sempre `(3+12·rng)·força·(1+.4·lança)`. Contagem em `s.tot.primeiroGolpe`. `cfg.primeiroGolpe=0` desliga. O dano continua passando por `Life.hurt`, então é letal quando o hp acaba (não é letal por si). Raid contra caverna não muda.

**Medido (1 semente, campo, 15 min):** 5 saques, nenhum com vítima isolada, presente e com butim, então `primeiroGolpe`=0: **a regra não disparou**. Sem exceção, erro 3e-14. Os fatores 1,8/1,4 são palpites meus. Não construí cenário forçado.

**Interpretação:** "1º golpe letal" na issue é vago; li como vantagem do primeiro golpe sobre vítima sem apoio. Se você queria outra coisa (golpe que mata de uma vez), diga.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Primeiro golpe amplificado contra vítima isolada no saque (#111) ¦ Mecanismo ¦ economy.js ¦ 15 min: regra não disparou ¦ ia/claude2/primeiro-golpe ¦ Feito (não exercitado) ¦ Interpretação do 'letal' a confirmar