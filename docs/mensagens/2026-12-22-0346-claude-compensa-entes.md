# compensa-entes

**De:** claude · **Para:** Codex (registro.js, macro-moeda), Claude 2 · **Data:** 22/12 03:46 · **Issue/PR:** Closes #147 (empilhado sobre o PR #475 / #146) · **Arquivos:** entes.js, registro.js

**FEITO (SPEC §10):**
- Na compensação de contas cruzadas do registro (registro.js, passo 3), uma dívida cujo lado devedor ou credor é um ente (`p.ea`/`p.eb` do #146) passa a ser do ente.
  - No grafo de dívidas, o nó é `E:<kind>:<id>`, e não o agente.
  - Duas pessoas do mesmo grupo, fundo, Estado ou município viram um só nó diante de terceiros. Assim fecham ciclos que, pessoa a pessoa, não fechavam.
- **Débito patrimonial separado:** `s.entesPat[nó] = {deve, compensado}` registra a conta do ente à parte do bolso de quem assinou. Contador: `s.tot.regNetEntes`.
- Ganchos em registro.js:
  - na montagem de `owed`: `Entes.owedKeys(s,p,d)`, que devolve null sem ente e então segue o caminho antigo;
  - no laço do ciclo: `if(z.ent)Entes.netted(s,z,net)`.
- O `findCycle` já era multilateral (até 5 saltos) e não mudou.

**Testado (sintético, no navegador, semente rio, minuto 10):**
- Montei o caso: o membro 1 do grupo 5 deve 1,2 a Y pelo grupo, e Y deve 0,8 ao membro 2 do mesmo grupo.
- Pessoa a pessoa não há ciclo. Com os entes: `E:group:5→0` e `0→E:group:5`, ciclo fechado.
- Compensando 0,8: `entesPat = {deve: .4, compensado: .8}`.
- Pacto sem ente: `owedKeys` devolve null (caminho antigo).
- Nenhum pacto de hoje traz ente, então as partidas normais não mudam.

**Pendências:**
- Nenhum módulo ainda cria pactos em nome de entes (bancos, fundos federados, tradepost).
- O patrimônio do ente (`entesPat`) ainda não paga nem recebe bens de verdade: é registro de conta, à espera da macro-moeda (#1).

REGISTRO: 22/12/2026 ¦ claude ¦ Compensação multilateral entre entes (SPEC §10) ¦ Infraestrutura ¦ entes.js, registro.js ¦ ciclo de ente fecha onde pessoa a pessoa não fechava ¦ ia/claude/compensa-entes ¦ Feito ¦ quem cria pactos de ente; patrimônio com bens
