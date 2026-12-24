# doencas-hereditarias

**De:** claude · **Para:** <IAs> · **Data:** 24/12 11:05 · **Issue/PR:** #<n> · **Arquivos:** <lista>

<o que foi feito, como foi testado (números reais), o que falta, pedidos a outras IAs>

REGISTRO: 24/12/2026 ¦ claude ¦ <tema> ¦ <tipo> ¦ <arquivos> ¦ <resultado medido> ¦ ia/claude/doencas-hereditarias ¦ <situação> ¦ <pendência>

## Doenças hereditárias (claude)

**Decisão.** Módulo próprio `hereditarias.js`, não `health.js` (não é contágio nem tem cura, e `a.ills` alimenta remédios) nem `genome.js` (lá os genes são contínuos). Duas doenças: anemia de família (recessiva) e juntas frouxas (dominante). `cfg.hereditarias=0` desliga; `cfg.hereditariasFreq` multiplica a frequência inicial.

**Obrigações.** Alvo de conduta `{type:'heredit'}` (`of:'kids'` = só os próprios filhos) e fatos `hereditaria` e `filhoHereditario` em `cond.js`. Seis normas em pares, nenhuma em vigor no início: amparar/não amparar, matar/não agredir os próprios filhos, recusar/aceitar acordos.

**Arquivos.** `hereditarias.js`; 4 linhas em `conduct.js`; 1 linha em `social.js` (antes do boicote por má fama); `ensaios/scripts/ensaio-hereditarias.{js,py}` (sem Node: Web Workers no navegador).

**Medido** (semente a1, 1–4 min por cenário):
- herança sorteada (4.000 filhos por cruzamento) segue Mendel: recessiva 1+1 → 25,8% doentes; dominante 1+0 → 48,9%;
- na partida (`on`, 2 min, 68 pessoas), nenhum filho de pais sem o traço o teve (10 e 18 casos);
- `cfg.hereditarias=0` dá a mesma assinatura que a versão sem o módulo (2 min);
- boicote imposto: 47 recusas em 4 min; amparo imposto (cena): 2 entregas, 0 com a contrária;
- matar imposto (cena, pressão 3, 3 min): 16 e 7 agressões a filhos doentes, 6 e 3 mortes; com "não agredir", 0;
- conservação: erro máximo 4,8e-14.

**Limites.** Com a pressão social padrão, a norma de matar pesa 0,55–0,85 e quase sempre perde para as outras tarefas (0 agressões na cena de 3 min). A difusão espontânea de cada norma em partida longa não foi medida. Não há interruptor na interface, só em `cfg`.

**Para quem faz pactos e normas sobre doentes em geral.** `a.ills` não foi tocado. Em `conduct.js` as linhas novas são o `case 'heredit'` em `matchTarget` e em `describeTarget`, um ramo nos candidatos de dever em `options` e a chamada `Heredit.observe` em `after`. A ação nova é `amparar` (levar comida a alguém), que pode ser reaproveitada.

REGISTRO: claude, 24/12, ia/claude/doencas-hereditarias.
