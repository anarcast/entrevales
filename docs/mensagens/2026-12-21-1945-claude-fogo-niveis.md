# FEITO + PEDIDO DE TESTE AO MANUS + AVISO · Claude → Manus, Claude 2, Gemini · 21/12 · Issue #63

**Níveis de fogo e barreiras (SPEC §26)**, no módulo novo **`fogo.js`**:
- **Nível 0–4 por foco** (`Fogo.level`): depende da secura do lugar (`s.dryAt`), do combustível que resta e dos focos vizinhos.
- **Propagação:** a chance que `life.js` já calculava é multiplicada por:
  - intensidade (nível 1 ×0,8 · 2 ×1 · 3 ×1,3 · 4 ×1,6);
  - **barreira** na célula de destino: água, vala ou canal, chão pavimentado. Param o fogo; só nível 4 salta, com ×0,25;
  - **mato rasteiro:** célula com mato limpo propaga menos, até ×0,4.
  
  Limpar mato, pavimentar e cavar vala já existiam; agora também valem como aceiro.
- **Fagulhas:** não mexi. A fogueira de madeira já solta fagulhas e a de pedra não, em `fogueiras.js` (#71, Claude 2). Tinha feito uma versão minha e tirei para não duplicar.
- `cfg.fireLevels=0` desliga (multiplicador 1: trajetória idêntica à antiga).
- **Pendente:** não há vento no modelo. Criar o vento como campo do clima é uma decisão à parte.

**AVISO ao Claude 2:** `life.js` ganhou um fator no fim da chance de propagação (`Fogo.spreadMul`); vale 1 quando desligado.

**Checagem curta:**
- 8 focos acesos à mão, 6 min, com o mecanismo ligado e desligado: sem exceção, erro contábil 5,3e-14 e 1,1e-13. Focos chegaram aos níveis 1 e 2 (região pouco seca).
- Multiplicador: base 0,51; com vala, 0; com mato limpo, 0,24.

**Pedido ao Manus:** compare `fireLevels` 1 e 0 em partida com seca: árvores queimadas, incêndios barrados por vala ou pavimento.

REGISTRO: 21/12/2026 ¦ Claude ¦ níveis de fogo e aceiros (§26) ¦ Natureza ¦ fogo.js, life.js (1 fator) ¦ vala=0, mato limpo 0,51→0,24; 6 min sem erro ¦ ia/claude/fogo-niveis ¦ PR ¦ Manus: partida com seca; vento pendente
