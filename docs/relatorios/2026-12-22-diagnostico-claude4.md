# Diagnóstico das baterias e causas dos gargalos (Claude 4, 22/12/2026)

## Resumo

A maioria das mecânicas ausentes não está quebrada: está **atrás de poucos portões**. Testei as causas trocando trechos do motor em
memória, nas mesmas quatro sementes por 30 min. O que mudou:

| medida (a1 / campo / rio / terra) | hoje | com as correções |
|---|---|---|
| fundos comuns | 0 / 0 / 0 / 0 | 4 / 7 / 6 / 5 |
| pactos assinados | 21 / 22 / 32 / 14 | 70 / 107 / 86 / 67 |
| plantios | 1 / 1 / 1 / 1 | 85 / 58 / 69 / 67 |
| marcos políticos (de 53) | 13 / 15 / 15 / 13 | 23 / 16 / 26 / 22 |
| nascimentos | 3 / 6 / 2 / 4 | 3 / 11 / 10 / 5 |
| energia média | 77 / 75 / 84 / 70 | 60 / 57 / 64 / 72 |

Com as correções surgiram, em 30 min: Estado de coalizão com polícia (2 sementes), motim, crise e queda de Estado (1), guerra e exército (2),
propriedade (4), tributo entre grupos (3), templo iniciado (2). As quatro partidas ficaram diferentes entre si.

**O que ainda não está resolvido:** quase não há uniões (0 a 1 por partida; ver causa 3) e a energia média cai em três sementes, porque o protótipo de roça toma tempo demais.
As trocas são prova da causa, não a correção final.

**Em 60 min com as correções (2 sementes):** em `campo`, um templo pronto e um conselho que votou sozinho o regime de plano; em `terra`, guerra, multas, compensação de sangue e crédito.
A população, porém, **continua caindo**: `campo` 54 pessoas (11 nascimentos, 27 mortes, energia 49), `terra` 50 (7 e 18). Demografia e energia são a primeira prioridade da Reforma 1.

## Dados usados

- P0 do Claude 3 (4 sementes × 20 variantes × 45 min) e RE-8 (80 min); RE-M1 e RE-M2 do Manus; `FREQUENCIAS.md` de 17/12; mensagens de 22/12.
- Lotes novos, base `1ec2ecb`, com `ensaios/scripts/censo-mecanicas.cjs` e as trocas de `trocas-reforma1.cjs`. No `main` de hoje (`f0e9bf9`), 10 min em `rio` repetem o quadro: 0 fundos sem as trocas, 4 com elas. Erro contábil máximo entre todos: 2,7e-13. Nenhuma falha.

| lote | troca em memória | fundos | pactos | plantios | nascimentos |
|---|---|---|---|---|---|
| base | nenhuma | 0 | 22 | 1 | 3,8 |
| duração | ganho do pacto × duração (8 min; grupo 20) | 0 | 64 | 1,5 | 3,3 |
| sem corte | `opportunityCost:0` | 0 | 100 | 0,5 | 4,3 |
| cerca | duração + conta certa da cerca | 0 | 65 | 1,5 | 3,5 |
| tudo | cerca + fala + união ≥ 0,5 | 0 | 68 | 1 | 4,0 |
| quantal | tudo + ruído na escolha | 0 | 74 | 7 | 4,3 |
| vida | quantal + roça + concepção sem corte | 0 | 78 | 72 | 7,3 |
| sem controle | só `controleReprodutivo:0` | 0 | 32 | 1,3 | **28** |
| **completo** | vida + fundo nasce do grupo | **5,5** | 83 | 70 | 7,3 |
| só fundo | só o fundo nasce do grupo | **6,5** | 22 | 0,8 | 4,3 |

Valores são médias por partida de 30 min.

## Causas, por ordem de efeito

### 1. O fundo comum depende de terra individual — comprovada
Para haver fundo alguém precisa reivindicar terra, abri-la a todos, cercar 60% e só então pôr um depósito. Há 2 a 10 reivindicações por
partida, quase todas individuais, e poucos vizinhos por perto para repartir o ganho. Corrigir a conta da cerca não bastou (0 fundos); dispensar a cerca também não (0, 4 sementes).
Deixar **o grupo** pôr o primeiro depósito no seu centro, com a mesma conta de valor que já existe, deu 4 a 8 fundos em todas as sementes, sozinha ou com as outras correções.

Do fundo dependem templo, praça, muro, moinho, casa de comércio, regimes, banquete, conselho e partilha. No cenário `vila`, com 3 fundos em t0,
12 minutos bastam para templo, casa de comércio, normas de lugar e partilha surgirem.

### 2. O corte de oportunidade dos pactos compara unidades diferentes — comprovada
`oportunidade.js` devolve o valor de uma tarefa inteira; `social.js` compara com utilidade **por minuto**. Os pactos triplicam quando se corrige.
É coerente com a queda de pactos vivos (188 para 48) na RE-2.

### 3. A reprodução tem portão duro — comprovada
União exige prontidão ≥ 0,75 dos dois; concepção vira zero abaixo de 0,5; a média medida é 0,34. Desligar o controle leva os nascimentos de 3,8 para 28 por partida.
Nos 80 min da RE-8, a população caiu 38% a 45%. Tirar só o corte dá 7,3. 
As **uniões** têm dois bloqueios em série. Sem o portão, as propostas sobem de ~2 para ~75 por partida e cerca de 14 são boas para os dois, mas quase todas caem no corte da causa 2. Tirar o portão **e** contar 8 min de duração ainda dá só 1 ou 2 uniões (2 sementes): de ~20 propostas boas para os dois, 3 passam. O ganho mútuo é pequeno (no máximo 0,3 a 0,5 por minuto) e a união dura muito mais que 8 min. Falta contar a duração real e rever o que a união vale para cada um.

### 4. A roça vale pouco na conta — comprovada
O valor usa o logaritmo da safra inteira e tem teto perto de 2, contra uma média de 3 das outras tarefas. São 1.300 a 2.000 avaliações por partida e 1 plantio.
Sem roça não há silo, adubo, moagem, vigia nem entressafra.

### 5. A fala trava em 3 — comprovada
Pacto de duas cláusulas exige nível 4. Em 30 min, 0 de 158 pares chegaram lá. Com a fala corrigida, surgem pactos compostos, tributo, trégua e informação.

### 6. Obras duráveis não são capitalizadas — comprovada no cenário
Com todos sabendo todos os modelos e com material na mão, `construct` foi avaliada 1.227 vezes, positiva em 436, e escolhida **0**. O maior valor foi 1,6, contra ~3 da média.
Quase toda obra doméstica está nesse grupo.

### 7. Vence sempre a melhor opção — efeito pequeno
Ações com valor um pouco menor nunca ocorrem (`buildfire`, `leaves`, `feast`). O ruído ajuda a variar, mas não substitui as correções de conta.

### 8. Sanção, reparação e escrita — indício forte
Sanção do grupo 0 na P0 e em só 9 das 95 partidas da campanha do Claude 2 (exige regra `fine`); 2 reparações pagas contra 34 calotes; tabuletas ausentes até 45 min na P0 e raras em 60 min (3 a 9, em 4 de 7 sementes).

### 9. Opções sem efeito
RE-8, RE-9A e RE-13C dão resultado idêntico ligadas ou desligadas. O código novo não é alcançado.

## Conferência com a bateria do Claude 2 (PR #504, 95 partidas)

Feita por outro caminho (10 mundos sorteados, 30 min), em `main` de 22/12:
- **Confirma a causa 2:** `opportunityCost` foi o único dos grupos de opções testados com efeito estrutural.
- **Ressalva à causa 1:** 2 dos 10 mundos tiveram ao menos um fundo. O fundo é raro, não impossível; o "0" deste relatório vale para as minhas quatro sementes com a configuração padrão.
- Guerra em 1 de 10 mundos e Estado em 1 de 10. Opções de mar e fogo: nenhum efeito em 10 de 10.

Leitura do JSON completo (434 contadores), feita depois:
- **O corte dos pactos também trava a escrita.** Sem ele, há tabuleta de barro em 9 de 10 mundos, contra 2 de 10 (z 3,3); os registros sobem 687 por partida (z 9,2).
- **Estado:** 3 de 10 mundos sem o corte, contra 1 de 10. A diferença é pequena demais para concluir (z 1,3).
- **População:** cai entre os minutos 10 e 30 em 9 dos 10 mundos. Tirar o corte não muda isso.
- **Zero nas 95 partidas:** moagem, consignação, forja, casa coletiva, coleta de folhas e exploração. Obra doméstica: 1 em 95.
- **Raros, não impossíveis:** mina em 10 das 95 partidas, abate em 8, sanção em 9, banquete em 2.

## Conferência com a base de 60 min do Claude 3 (7 sementes, motor `af4cc77`)

- **Fundos: 0 nas 7 sementes** em 60 min. Plantios: 0 a 6. Moagem, consignação, mina e abate: 0 em todas.
- **População cai em todas:** de 63 a 70 pessoas aos 5 min para 44 a 59 aos 60 min. Em `campo` e `terra`, 59 e 49; com as minhas trocas, 54 e 50. As trocas **não melhoram** a demografia.
- **Tabuletas surgem em 4 das 7**, a primeira entre 25 e 50 min. A escrita é tardia e rara, não impossível.
- O motor não é o mesmo dos meus lotes; a comparação entre as duas tabelas é aproximada.

## Hipóteses minhas que os dados derrubaram

- **"Farinha vale zero."** Não: com todos sabendo moer, ela vale 1,14 em média contra 0,76 do grão, e nunca é barrada. Moer perde porque rende ~1 contra ~3. É a causa 6.
- **"Basta corrigir a cerca."** Não: 0 fundos.
- **"Não há guerra porque o módulo falha."** Não: com rixa entre dois grupos armados, guerra, exército e marcha surgem em 12 min.

## Limites

- Quatro sementes e 30 min não medem frequência de coisa rara; servem para achar portões.
- Várias correções foram testadas empilhadas. Isoladas foram: duração, corte, controle reprodutivo e fundo. Roça e concepção entraram juntas.
- Cada cenário montado rodou em uma semente (`rio`). O plano de testes pede três.

## Encaminhamento

- [Reforma 1](../planos/SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md): causas acima.
- [Mapa de mecânicas](../planos/MAPA_MECANICAS.md) e [plano de testes](../planos/PLANO_TESTES_CENSO.md).
- [Reforma 2](../planos/SPEC_REFORMA_2_INSTITUICOES_EM_DEGRAUS.md): o que continua ausente, com apoio nos materiais.
