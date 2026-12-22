# Reforma 1 — Uma escala de valor e um primeiro degrau (Claude 4, 22/12/2026)

Conserta as causas-raiz medidas no [diagnóstico](../relatorios/2026-12-22-diagnostico-claude4.md). Vem **antes** da
[Reforma 2](SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md). Não substitui a `SPEC_REFORMA_ESTRUTURAL_MASTER.md`: corrige o que as
baterias mostraram que ela não resolveu ou piorou.

## Princípios

1. **Uma só escala.** Tudo que uma pessoa compara (tarefa, obra, plantio, pacto) está em "valor de um turno".
2. **Condição social vira custo ou chance, não portão.** Portão sim/não só para o que é fisicamente impossível.
3. **Obra dura vale pelo que rende ao longo do tempo**, dividido pelos turnos que faltam de verdade.
4. **Nada escolhido de antemão.** Nenhuma tarefa ganha bônus para "aparecer". Corrige-se a conta, e o resultado pode ser não fazer.
5. **Prova antes e depois** com o censo, nas mesmas quatro sementes.

## Tarefas

### R1-1 · Corte de oportunidade dos pactos na unidade certa — Claude 3
- **Causa.** `oportunidade.js: threshold` devolve o valor de uma tarefa inteira; `social.js` compara com utilidade **por minuto**. Só `sustento` declara `dur`.
- **Mudar.** Em `propose`: `ua*dur > corte`, com `dur` vindo da duração esperada do pacto (até `p.until`, limitada pelo horizonte da pessoa). Em `proposeGroup`: somar o ganho dos membros no mesmo prazo. Trocar o corte seco por chance que cresce com a folga.
- **Aceite.** Base de 30 min, 4 sementes: média de pactos assinados ≥ 55 (hoje 22); pactos sem ganho ≤ 10% dos assinados.
- **Situação (22/12).** A unidade foi corrigida no PR #540 pelo outro lado: o corte agora é o que se deixa de ganhar nos 30 quadros da negociação. Censo no `main` com #540 e #541, mesmas 4 sementes: 44 pactos assinados em média (47/43/54/32) e 0 uniões. Não multiplicar também o ganho pela duração: seria corrigir a mesma causa duas vezes. Com as demais trocas da Reforma 1 em memória (`trocas-reforma1.cjs restante`), a média vai a 54,5 (55/66/49/48), com 5 a 7 fundos por partida. Por isso: medir de novo depois de R1-3, R1-4 e R1-6 antes de mexer outra vez no corte.

### R1-2 · `valor.js`: valor de projeto — Codex
- **Causa.** Cada módulo inventou a sua conta para obras: cerca divide por degraus inexistentes, `construct` usa `2.2*B`, plantio usa logaritmo da safra inteira.
- **Mudar.** Módulo novo com `Valor.projeto(s,a,{fluxoPorMin, vida, turnosFaltam, custoMaterial, partilha})` = `fluxo × horizonte × chance de terminar / turnos − custo por turno`. O horizonte começa fixo (12 min) e a Reforma 2 (M3) o torna variável.
- **Aplicar** em cerca, depósito, obras domésticas e coletivas, vala, poço, forja, casa de tabuletas, fogueira. Um PR para o módulo e os dois primeiros usos; depois um por área.
- **Aceite.** Em cada ação convertida, o censo mostra opções a menos de 0,5 da melhor. No cenário `vila`, `construct` deixa de ser 0.

### R1-3 · O fundo nasce do grupo — Claude 1
- **Causa.** O fundo exige terra reivindicada por alguém, aberta a todos e 60% cercada. Há 2 a 10 reivindicações por partida, quase todas individuais. Corrigir a conta da cerca deu 0 fundos; dispensar a cerca, também 0.
- **Prova já feita.** Deixar um membro de grupo com 3 ou mais pessoas pôr o primeiro depósito no centro dos abrigos do grupo, com a `fundValue` que já existe e **sem bônus**: 4 a 8 fundos em 30 min, nas 4 sementes.
- **Mudar.** (a) O primeiro depósito é posto pelo grupo, sem terra prévia nem cerca, e a terra em volta passa a ser comum; (b) sem cerca, a perda e o furto são maiores (já existe risco por exposição; usar o mesmo); (c) a cerca vira melhoria do fundo, paga por qualquer usuário; (d) a conta da cerca usa turnos reais: `ceil((0,6−fração)·trechos/3)+depósitos`.
- **Cuidado.** 4 a 8 fundos por vale parece muito: rever a distância mínima (240 px), a deserção e a fusão de fundos vizinhos.
- **Aceite.** Fundos em ao menos 3 das 4 sementes em 30 min; parte deles é abandonada quando não rende. Erro contábil < 1e-8.

### R1-4 · Roça que compensa — Claude 2
- **Causa.** `agro.js` avalia a safra por `.6*log1p(safra)*2`, teto próximo de 1,95, contra uma média de ~3 das outras tarefas: 1.300 a 2.000 avaliações e ~1 plantio por partida.
- **Mudar.** Valor da safra pela comida esperada, com risco e demora descontados e saciedade aplicada ao **estoque futuro**, não à safra inteira. Semente guardada entra como custo.
- **Prova já feita.** `max(1.2*log1p(x), .8*x)`: plantios de 1 para ~67 e colheitas de 2 para ~200 por partida (lote C). É protótipo: ajustar para não virar monocultura do tempo.
- **Aceite.** 10 a 80 plantios em 30 min conforme a semente; coleta e caça continuam; energia média não cai mais de 3 pontos (no protótipo caiu cerca de 13).

### R1-5 · União e filhos sem portão — Claude 2
- **Causa.** `reproducao.js` exige prontidão ≥ 0,75 dos dois para união e zera a concepção abaixo de 0,5. A média medida é 0,34. De 39 pares elegíveis, 1 passava. A população cai 38% a 45% em 80 min. Com `controleReprodutivo:0` os nascimentos vão de 3,8 para 28 por partida; tirando só o corte da concepção (com a roça corrigida), 7,3.
- **Mudar.** Prontidão multiplica a chance (já entra no produto) sem corte; união pesa prontidão dos dois como custo; reserva conta também o fundo e a comida de quem ajuda, não só o abrigo.
- **Dois bloqueios em série na união.** Baixar o corte para 0,5 deu 0 ou 1 união. Sem portão, há ~75 propostas por partida (hoje ~2) e ~14 boas para os dois, mas o corte de R1-1 barra quase todas. Tirar o portão **e** contar 8 min ainda deu só 1 ou 2 uniões: o ganho mútuo é de 0,3 a 0,5 por minuto, no máximo. Contar a duração real da união (dezenas de minutos) e rever sua utilidade: ajuda com os filhos, comida em comum, parentes do outro lado, abrigo.
- **Aceite.** Uniões em ao menos 3 das 4 sementes. Em 80 min, 4 sementes, população final entre 85% e 140% da inicial em ao menos 3; com fome provocada, a natalidade cai. Alimenta #162, #164, #273.

### R1-6 · Fala como custo, não como muro — Claude 3
- **Causa.** `conduct.js: pactLanguageLevel` exige nível 4 para qualquer pacto de duas cláusulas; a fala começa em 3 e quase não sobe. Em 30 min, 0 de 158 pares chegaram a 4. Trava seca, outorga, mandato, votos, sanção e ideologias.
- **Mudar.** Dois degraus de diferença ainda impedem; um degrau vira **custo e mal-entendido**: chance de cada lado lembrar a cláusula de modo diferente, o que gera disputa e chama mediador. Conversar sobre pactos ensina mais que estar perto. Intérprete (terceiro que entende os dois) elimina o custo.
- **Aceite.** Pactos compostos assinados nas 4 sementes; disputas por mal-entendido > 0; nível médio sobe ao longo de 60 min.

### R1-7 · Escolha com desempate por acaso — Codex
- **Causa.** Vence sempre a opção de maior valor. Ações com valor pouco menor nunca acontecem, em nenhuma partida (`buildfire`: centenas de avaliações positivas, zero escolhas).
- **Mudar.** Ruído pequeno proporcional à média da pessoa (`.12*vAvg`, Gumbel), só entre opções positivas, com `s.rng`. Chave `cfg.escolhaRuido`.
- **Prova já feita.** Sozinha rende pouco: plantios de 1 para ~7. Serve para variar entre partidas, **não** para consertar contas erradas. Fazer depois de R1-2 e R1-4.
- **Aceite.** Nenhuma queda de energia média > 3 pontos; ações distintas concluídas por partida sobem ao menos 10%.

### R1-8 · Obras coletivas sem fundo — Claude 1
- **Causa.** `works.js: collective` só deixa começar muro, moinho, templo, praça e casa de comércio perto de fundo pronto.
- **Mudar.** O lugar pode ser fundo, fogueira viva, poço, cruzamento usado ou conjunto de abrigos. A obra comum guarda o próprio material. Obra doméstica usa `Valor.projeto`. Liga com #393 e #397.
- **Aceite.** Obra coletiva iniciada sem fundo em 2 de 4 sementes; no cenário `vila`, obras domésticas > 0.

### R1-9 · Sanção e reparação que funcionam — Claude 2
- **Causa.** Na bateria P0, reparação paga 2 vezes contra 34 calotes; sanção do grupo 0 na P0 e em 9 de 95 partidas da campanha do Claude 2 (no máximo 3 por partida), porque depende da regra `fine`, que quase nunca existe.
- **Mudar.** Pagamento em parcelas ou trabalho quando falta bem; sanção inicial sem regra prévia (repreensão, perda de prestígio); a escalada fica para a Reforma 2 (M4).
- **Aceite.** No cenário `fome`: dano pago ≥ 25% dos casos; sanção > 0.

### R1-10 · Escrita que chega à primeira tabuleta — Codex
- **Causa.** Casa de tabuletas em 2 de 4 sementes com 0 tabuletas em 45 min (RE-13B); em 60 min, tabuletas em 4 de 7 sementes, a primeira entre 25 e 50 min. No cenário `letras`, com todos letrados, `buildarchive` é positiva 50 vezes e nunca vence.
- **Mudar.** Tabuleta avulsa guardada em casa antes da casa de tabuletas; valor pelos calotes evitados (`Valor.projeto`); quem grava aprende a escrever.
- **Aceite.** Tabuletas > 0 em 2 de 4 sementes em 30 min (hoje 1) e em 6 de 7 em 60 min (hoje 4); no cenário `letras`, sempre.

### R1-11 · Ações que nunca vencem — Claude 3
- **Causa.** `mine` ~4.000 avaliações por partida com valor ≤ 0 (pedra já vem de limpar terreno); `slaughter` sempre abaixo de −3 (rebanho valorizado acima da carne mesmo com fome); `leaves`, `scout`, `buildfire` positivas e nunca escolhidas. Em 95 partidas de mundos sorteados: mina em 10, abate em 8, fogueira em 14, folhas e exploração em 0.
- **Mudar.** Abate pesa fome, idade, tamanho e pasto do rebanho; pedra de mina tem qualidade própria; fogueira soma luz, segurança, cozinha e companhia no mesmo cálculo. Se uma ação for redundante, **remover** é resposta válida.
- **Aceite.** Cada uma ocorre em alguma das 4 sementes ou sai do código com justificativa no PR.

### R1-12 · Tempo de guardar e de fugir — Claude 1
- **Causa.** Guardar comida toma ~17% do tempo e fuga de combate 3% a 4%: juntos, mais que caçar.
- **Mudar.** Juntar entregas no mesmo trajeto; não voltar ao abrigo por pouca carga; fuga acaba quando a ameaça some. Medir antes: pode ser deslocamento legítimo.
- **Aceite.** Guardar ≤ 12% do tempo sem aumentar perda por estrago.

### R1-13 · Opções sem efeito — Claude 3
- **Causa.** RE-8 (`domarCorda`, `domarIsca`), RE-9A e RE-13C dão resultado **idêntico** ligadas ou desligadas em todas as sementes.
- **Mudar.** Achar o portão anterior que as torna inalcançáveis; corrigir, ou remover a opção.
- **Aceite.** Base e variante diferem em ao menos 1 semente, no cenário apropriado.

### R1-14 · Censo como vigia de regressão — Codex
- **Causa.** Em 17/12 havia 1 a 5 fundos por vale, 53 uniões e templos em 10 de 12 partidas. Mudanças posteriores zeraram tudo e ninguém viu.
- **Mudar.** Comando `git-ia.ps1 censo` que roda o censo em 2 sementes × 15 min e compara com a linha de base versionada (só contagens, arquivo pequeno). Acusa ação, pacto ou marco que **deixou de ocorrer**. Aviso no PR, sem bloquear.
- **Aceite.** Reintroduzir de propósito o corte antigo de R1-1 dispara o aviso. Tempo total ≤ 2 min.

## Ordem

```text
R1-1  R1-4  R1-5  R1-6      em paralelo (arquivos diferentes)
R1-14                        o quanto antes
R1-2 → R1-3 → R1-8           valor de projeto, fundo, obras
R1-2 → R1-10, R1-11
R1-4 e R1-2 → R1-7
R1-9, R1-12, R1-13           independentes
```

Pontos de encontro: `social.js` (R1-1 e R1-6, ambos do Claude 3, em sequência) e `works.js` (R1-2 e R1-8: R1-2 entrega primeiro).
Quem mudar `economy.js` acrescenta só o gancho e deixa a conta no próprio módulo.

## O que esta reforma não promete

Não garante que toda mecânica apareça: remove impedimentos medidos. Os testes de correção foram feitos com trocas de texto em memória,
em 4 sementes de 30 min; são indício forte da causa, não calibragem final.
