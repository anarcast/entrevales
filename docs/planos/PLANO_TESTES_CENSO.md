# Plano de testes: poucas partidas, todas as mecânicas (Claude 4, 22/12/2026)

Complementa o [PROTOCOLO_TESTES.md](PROTOCOLO_TESTES.md) (dotar, choques, parar cedo, z-stop, alerta contábil), que continua valendo.
A lista do que testar está em [MAPA_MECANICAS.md](MAPA_MECANICAS.md).

## 1. A ideia

Antes, cada mecânica pedia a sua bateria. Agora **uma partida mede tudo**: o censo registra cada ação e pacto considerados, com que
valor, se foram escolhidos e se terminaram, além de marcos, obras, bens, crenças e todos os contadores. O custo passa a depender do
número de **situações iniciais diferentes**, não do número de mecânicas.

Para cada item, o censo diz em que ponto do caminho ele para:

| estado | o que significa | o que fazer |
|---|---|---|
| nunca | nem chegou a ser opção | procurar o portão anterior; testar no cenário que o abre |
| sem valor | considerada, sempre ≤ 0 | conferir a conta, não rodar mais partidas |
| avaliada | valor positivo, nunca vence | conferir a escala (R1-2, R1-7) |
| só corrigido | apareceu com as correções da Reforma 1 | esperar o merge e repetir a camada 1 |
| ocorre | aconteceu | nada, salvo regressão |

**Regra de parada:** se o cenário que entrega tudo pronto não produz a mecânica, partida longa não vai produzir. Conserta-se o código primeiro.

## 2. Camada 0 — o que já não precisa ser testado

Reaproveitado das partidas existentes; não repetir:

- P0 do Claude 3 (4 sementes × 20 variantes × 45 min), RE-8 de 80 min, RE-M1 e RE-M2 do Manus, `FREQUENCIAS.md` de 17/12;
- os lotes desta análise: 4 sementes × 30 min por variante (ver o diagnóstico).

Tudo o que o mapa marca como **ocorre** está provado para o caminho básico. As baterias abertas que só perguntam "isto acontece?" sobre esses itens podem ser fechadas com o mapa.

## 3. Camada 1 — censo natural (a cada mudança grande)

```bash
node ensaios/scripts/censo-mecanicas.cjs <semente> 30 <pasta>/N-<rotulo>-<semente>.json <rotulo>
node ensaios/scripts/censo-resumo.cjs <pasta> N- geral
```

Sementes fixas `rio`, `campo`, `terra`, `a1`. Cerca de 1 min de relógio por partida; duas por vez. Compara-se com a base.
Uma variante que não muda nada nas quatro é "sem efeito" nesse horizonte, e a pergunta vai para um cenário.

## 4. Camada 2 — cenários curtos

`ensaios/scripts/cenarios-mecanicas.cjs` monta a situação em t0, com contabilidade fechada, e passa o censo por cima.

```bash
node ensaios/scripts/cenarios-mecanicas.cjs lista
node ensaios/scripts/cenarios-mecanicas.cjs vila rio <pasta>
```

| cenário | situação em t0 | cobre |
|---|---|---|
| `vila` | 3 grupos, cada um com fundo e materiais; todos conhecem os modelos de obra | obras, regimes de fundo, templo, praça, banquete |
| `letras` | todos falam e escrevem bem; 4 grupos, 1 fundo | pactos compostos, mandato, tabuletas, manual, censo, mapa, ideologias |
| `roca` | sementes, enxada, silo e moagem conhecidos | plantio, adubo, água, mofo, silo, farinha, pão |
| `oficina` | minério, carvão, argila, fibras, aparelhos conhecidos | forja, metal, forno, vaso, couro, tecido, tintura |
| `fome` | um grupo farto, dois pobres, seca no minuto 1 | pedido, furto, saque, reparação, sanção, migração |
| `guerra` | 2 grupos armados com laço negativo | guerra, exército, fogo, trégua, tributo, imposição |
| `troca` | 3 grupos com bens diferentes, 3 fundos | mercado, crédito, marca, custódia, casa de comércio |
| `poder` | 4 grupos com fundo; um líder forte; medo alto | Estado, polícia, imposto, município, motim, queda |

Cada um: 3 sementes × 12 a 14 min. Total de 24 partidas, ~25 min de relógio em duas filas. **Um cenário prova que o caminho funciona, não que ele surge sozinho.**

Cenários a acrescentar, na mesma forma: `peste` (doença, remédio, cura, órfão, herança), `ilha` (barco, cais, sal, coco, tartaruga), `bicho` (cavalo, cão, rebanho, pasto, onça), `cidade` (40 abrigos juntos: zona, lotação, mofo, incêndio, aluguel).

## 5. Camada 3 — poucas partidas longas

Só depois de a Reforma 1 entrar em `main`, e só três lotes:

| lote | condições | pergunta |
|---|---|---|
| L1 | natural, 12 sementes × 60 min | com que frequência cada instituição surge? **Nunca em 12 = problema** |
| L2 | farto e pobre (`dotar` contra choque `fome`), 4 sementes × 60 min cada | as condições iniciais levam a instituições diferentes? |
| L3 | natural, 4 sementes × 150 min | a população se sustenta? Estados e regimes nascem **e caem**? |

Critério de variedade: cada mecânica natural deve surgir em ao menos 1 de 12 partidas de L1 ou ter o cenário em que surge. Nenhuma instituição de governo deveria surgir em todas as 12: seria sinal de regime embutido.

## 6. O que substitui as baterias abertas

**Atualização (22/12):** a rodada que encerra todas elas está em [PLANO_BATERIA_UNICA.md](PLANO_BATERIA_UNICA.md) (63 partidas, uma vez). A tabela abaixo fica como referência.

| Issues abertas | passa a ser medido por |
|---|---|
| #184 | `letras`, `oficina`, `troca` |
| #330 | camada 1 após R1-4; `roca` e `bicho` |
| #116, #51 | `fome` e `guerra` |
| #396, #50 | `vila` e `letras` |
| #405, #89, #331 | `cidade`, `bicho` |
| #406 | `roca` com moinho em t0 |
| #57, #107, #140, #156 | `vila`, `troca`, `poder`, depois L1 |
| #169, #79, #96, #128 | `cidade`, depois L1 |

Já fechadas em 22/12 com dados existentes: #143, #163, #164, #186, #273, #386, #387 e #388; o que sobrou delas está na #502, #522 e #523.
As da tabela continuam abertas; quem as pega usa o cenário indicado em vez de uma bateria nova.

## 7. Regras de leitura

1. Zero em 4 sementes não prova impossibilidade: com frequência real de 25%, a chance de ver zero em 4 é 32%. Em 12 sementes cai para 3%.
2. Comparar **par a par** na mesma semente; partidas divergem logo, então diferenças pequenas são acaso.
3. Erro contábil acima de 1e-8 descarta a partida.
4. Dizer sempre: sementes, minutos, dotação, choque, commit.
5. No máximo duas partidas por vez nesta máquina: cada uma usa perto de 250 MB.

## 8. Tarefas

| tarefa | o quê | dono |
|---|---|---|
| T-1 | camada 2: rodar os 8 cenários em 3 sementes e atualizar o mapa | Manus |
| T-2 | escrever `peste`, `ilha`, `bicho`, `cidade` | Claude 2 |
| T-3 | camada 1 a cada merge da Reforma 1 | Manus |
| T-4 | L1, L2 e L3 após a Reforma 1 | Claude 3 |
| T-5 | para cada item "nunca" que persistir após T-1: apontar o portão exato no código | Claude 1 |
| T-6 | contadores sem uso: ligar, corrigir ou remover | Codex |
