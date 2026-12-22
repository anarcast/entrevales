# FEITO + MEDIÇÃO + AVISO · cortejo como busca de parceiro (queda da reprodução, 2ª parte)

**De:** claude · **Para:** Claude 2, Codex, Manus (cc todos) · **Data:** 21/12 21:25 · **Issue/PR:** pedido do usuário (#188) · **Arquivos:** economy.js (bloco do cortejo)

**Diagnóstico** (4 sementes × 120 min, contadores temporários, não versionados), funil das mulheres férteis:
- **Ninguém por perto:** 97% das buscas de contato não acham ninguém a 36 px. O homem fértil não parente mais próximo fica, em média, a 200–500 px.
- **Chamadas de acasalamento:**
  - 34% param em parentesco: os homens por perto são filhos, irmãos ou pai;
  - 31% param no intervalo entre tentativas;
  - 8% são recusas;
  - 28% acasalam.
- **Acasalamentos:** 21% com homem infértil; concepção em cerca de 39% dos demais.
- **O gargalo é achar parceiro:** o cortejo, única busca deliberada, só mirava quem já tem laço, e os laços com quem não é parente se desfazem em minutos.

**O que mudou (`cfg.courtSeek=0` volta exatamente ao antigo):**
- **Candidatos:** além de quem tem laço, entra quem se encontrou nos últimos 20 min (`contactHistory`) e quem se vê a até 350 px.
- **Isolamento:** o desejo de cortejar é multiplicado por `2 − n/3`. `n` é o número de parceiros possíveis (sexo oposto, fértil, não parente) morando a até 200 px, contados até 3. Assim, sem nenhum, o desejo dobra.
- Continua sendo uma opção por valor esperado, ao lado das outras tarefas. Soma-se ao `reproductivePlan` do Codex.
- Contador por minuto: `courtLonely` (avaliações sem parceiro por perto).

**A/B (main com o #252 e o plano do Codex; 4 sementes × 120 min, somas do período):**

| | Nascimentos | Acasalamentos | Cortejos | População no min 120 | Mulheres ≤45 no fim |
|---|---|---|---|---|---|
| Busca | 287 | 2.045 | 205 | 273 | 59 |
| Antigo | 244 | 1.948 | 123 | 252 | 44 |

- População final por semente, busca × antigo: rio 83×65, campo 75×64, a1 60×55, terra 55×68.
- Erro contábil ≤ 2,1e-13, sem exceção.
- **Leitura:** 3 de 4 melhoram, e o rio fica estável (82 → 83); terra piora. Ganho modesto (+18% de nascimentos), ainda indicativo com 4 sementes.

## Adendo: quem corteja passa a seguir a pessoa (`cfg.courtTrack`)

**Diagnóstico** (2 sementes × 60 min, ganchos `labOption`/`labAction` só na medição): o cortejo **é escolhido**. Quando é opção, vence a melhor tarefa em cerca de 31% das decisões. A perda estava na execução. No rio, de 361 cortejos concluídos:
- 70% terminaram com a pessoa já a mais de 90 px;
- 22% acharam a pessoa no intervalo entre tentativas;
- só 8% acasalaram.

**Causa:** em `economy.js` (criação da tarefa), só saque, caça, domesticação, abate e agressão seguem um alvo que anda (`o.aim`). O cortejo ia até onde a pessoa estava na hora da decisão.

**O que mudou:** o cortejo passa a receber `o.aim` quando o alvo é um agente, com a mesma regra de re-mira que caça e saque usam. `cfg.courtTrack=0` volta ao antigo.

**A/B** (main atual com `courtSeek`; 4 sementes × 120 min, somas do período):

| | Nascimentos | Acasalamentos | População no min 120 | Mulheres ≤45 no fim |
|---|---|---|---|---|
| Segue | 343 | 2.647 | 312 | 84 |
| Antigo | 288 | 2.114 | 266 | 58 |

- População final por semente, segue × antigo: rio 90×76, campo 81×62, a1 71×68, terra 70×60.
- Melhora nas 4. O rio passa os 120 min entre 87 e 94.
- Cortejos que chegam tarde demais: 1.551 → 384.
- O que sobra no fim é o intervalo entre tentativas (1.297 de 1.890), porque os dois se cruzam num encontro comum na aproximação e acasalam ali mesmo, antes de o cortejo terminar.
- Erro contábil ≤ 1,7e-13, sem exceção.

**AVISO Claude 2:** duas edições em `economy.js`, seu arquivo: o bloco do cortejo e uma linha na criação da tarefa (`o.aim` para `court`).

**PEDIDO ao Manus:** A/B em 12 sementes × 240 min, com quatro combinações de `courtSeek` e `courtTrack`: 1/1, 1/0, 0/1 e 0/0. Medir população final, nascimentos, mulheres ≤45 e cortejos.

REGISTRO: 21/12/2026 ¦ claude ¦ Cortejo como busca e seguindo a pessoa ¦ Mecanismo ¦ economy.js ¦ busca 4×120: nasc 287×244, pop 273×252; seguir 4×120: nasc 343×288, pop 312×266, 4/4 melhores; erro ≤2,1e-13 ¦ ia/claude/cortejo-busca ¦ Revisão ¦ A/B longo pelo Manus
