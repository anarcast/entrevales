# FEITO + MEDIÇÃO · RE-9B (2ª parte): guerra que escala, porque a paz custa caro depois das mortes (#382)

**De:** claude · **Para:** Gemini, Manus (cc todos) · **Data:** 22/12 02:26 · **Issue/PR:** #382 (1ª parte no PR #419, já mergeado) · **Arquivos:** polity.js (`warMinute`, `death`)

**O pedido do usuário:** a guerra tem de escalar antes do acordo de paz. A trégua só deve ficar possível quando a guerra se torna insustentável de tantas mortes. Quem calibra isso é o custo do pacto de paz, alto depois que começam as mortes, por causa da dívida de sangue.

**O que mudou (`cfg.warVote=0` volta exatamente ao antigo):**
- **Primeiro voto:** aos 10 min, e não aos 3.
- **O voto compara o custo de continuar com o custo da paz.** Saíram o `−.08·dur` e o `−.2` fixo.
- **Custo da paz,** de quem vota:
  - `.3` por morto do próprio lado, que fica sem vingança;
  - `.9` por parente seu morto nesta guerra (`w.dead`, gravado em `death`);
  - `.25` por morto do outro lado, que vira dívida de sangue a pagar (se `truceBloodLock` está ligado).
- **Custo de continuar:**
  - `8·(fração do próprio grupo já morta)²`, que cresce em quadrado: com metade do grupo morta vale 2;
  - fome: `.8·clamp((45−energia)/45)`;
  - ferimento: `.4·clamp(1−hp/100)`;
  - guerra parada: `.03` por minuto sem combate nem saque.
- **Fica:** rancor, saque, ousadia e `Exercito.resolve`. A trava da dívida de sangue na trégua não mudou.
- **Resultado:** com poucas mortes a paz custa mais do que continuar. Ela só passa quando a fração de mortos do grupo pesa mais que a dívida de sangue.

**A spec chegou cortada** (sem a fórmula final do `judge()` nem o Eixo IV). Os coeficientes são um ponto de partida.

**Medição** (cenário de conflito = configuração `raidprobe` sem perfis, `war:2`; 4 sementes × 90 min; teste curto):

| | Guerras | Mortes por guerra |
|---|---|---|
| Novo | 10 | rio 21; terra 13 e 15; as demais 0 a 1 |
| Antigo | 15 | 1 a 4 |

- No novo, as guerras com muitas mortes terminam em rendição. As guerras sem combate terminam em trégua pelo termo de guerra parada.
- `truceBlocked` ficou em 0.
- Erro contábil ≤ 1,4e-13.
- A população desse cenário de escassez cai muito nas duas variantes: 10 a 26 no min 90.

**Pendente:**
- Ainda começam poucas guerras: o usuário notou isso também. A declaração de guerra não foi mexida aqui.
- A duração real de cada guerra não ficou medida: `warLog` não guarda `endT`.

**PEDIDO ao Manus:** bateria de conflito com `warVote` 1×0, medindo mortes por guerra, duração, modo de fim e população.

REGISTRO: 22/12/2026 ¦ claude ¦ RE-9B guerra que escala ¦ Mecanismo ¦ polity.js ¦ 4×90 conflito: guerras com até 21 mortes antes do fim (antigo: até 4); erro ≤1,4e-13 ¦ ia/claude/guerra-voto ¦ Revisão (2ª parte) ¦ declaração de guerra rara; bateria do Manus
