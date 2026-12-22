# Baterias P0 (#386, #387, #388, #396, #405, #406) — Claude 3, 22/12/2026

Motor: `main` em d5065ae (até o PR 466). Ferramenta: `Bateria.rodar`. Script: `ensaios/scripts/bateria-p0.js`.
Principal: base contra cada mecanismo desligado, sementes rio, a1, campo e terra, 45 min (80 partidas, 57 min de máquina).
Nenhum erro de execução, nenhum alerta contábil (erro máximo 1,3e-13), nenhum colapso (população final média de 56 a 59).

**Limites que valem para tudo:** 4 sementes. Diferença pequena entre variantes é ruído; só trato como efeito o que aparece em 3 ou 4 sementes.
Variante idêntica à base nas 4 sementes quer dizer que o mecanismo não foi acionado: **inconclusivo**, não reprovado.

## Resultado por item

| Item | Critério | Medido | Veredito |
|---|---|---|---|
| RE-1 escada de crenças | ≥ 4 chaves institucionais ≥ .55 em 15 min | por grupo: 0 ou 1 chave (2 de 4 sementes têm 1). Grupos com chave ≥ .25: média 7,8 contra 2 desligado | **não atinge**; o efeito existe e é grande |
| RE-2 custo de oportunidade | > 85% menos trocas insignificantes sem derrubar as úteis (30 min) | insignificantes 0 contra 50–66; úteis 96 contra 290 (soma das 4) | **primeira metade passa, segunda falha** (úteis caem 67%) |
| RE-3 sombra da pesca | cardume > 25% em lagoa isolada | cardume médio .82 contra .79 | inconclusivo: nunca chegou perto do limiar e não testei lagoa isolada |
| RE-4 risco da lavoura | 60 min com seca: perder menos safra sem plantar menos | secas em 10, 20, 30, 40 e 50 min: plantios 14 = 14, colheitas com produto 18 = 18 | inconclusivo: cerca de 3 plantios por partida; predadores não forçados |
| RE-5 / RE-10B pactos | composição | pactoContexto muda a contagem em 1 de 4 sementes | efeito fraco |
| RE-6 consignação | consignação > 0 entre povoados | zero em todas | inconclusivo: não aconteceu |
| RE-7 ferraria | 45 min: oficina construída e peças forjadas | oficina nas 4 sementes; peça forjada em 1 (rio, 2) | parcial |
| RE-9A saque por fome | antes e depois do Estado | variante idêntica à base | inconclusivo: nunca acionou; nenhum Estado surgiu |
| RE-9B guerra | duração, mortes, fim | quase não houve guerra (exército em 1 semente) | inconclusivo |
| RE-10A causalidade | quem viu muda | difere em 2 sementes | medida específica não feita |
| RE-11 dissuasão | saque por vulnerabilidade | saques concluídos 102 ligado contra 69 desligado (3 de 4 sementes) | **direção inesperada**, vale olhar |
| RE-12A / 12B resposta ao dano | qual resposta prevalece | reparação 47, boicote 20, revide 15; sanção 0. Desligando reparação, as três somem (inclusive revide). Dano pago 2, calote 34 | reparação prevalece, mas quase nunca é paga |
| RE-13B escrita | ≥ 1 casa com pactos gravados | casa em 2 de 4 sementes, **0 tabuletas** | **não atinge** em 45 min |
| RE-13C poupança | obras duráveis contra comida perdida | variante idêntica à base | inconclusivo |
| RE-14A/B vigilância | tempo vigiado, furtos, comida | vigia por bem só ligada (0–7 min por partida); guardaBem gera 7–16 saídas de guarda | acionado; furtos não medidos por este script |
| #406 custos de moer | custos sem colapso; horas moendo e dor | ninguém moeu (moagemEsforco 0); idêntico à base | inconclusivo: exposição zero |

Cenário RE-8 (80 min, domar): ver a seção abaixo.

## Cenário RE-8 (#380): 80 min, domarCorda e domarIsca ligados contra desligados
Animais domados aos 80 min: rio 1, a1 6, campo 1, terra 0, ou seja, **domados > 0 em 3 de 4 sementes**. Mas as variantes são idênticas nas 4:
corda e isca não foram usadas, então o resultado **não se deve à RE-8**.

## Alerta: população cai depois dos 20 min
No cenário de 80 min (base), a população vai de 63–72 aos 20 min para 36–41 aos 80 min nas 4 sementes. É a queda já conhecida (#162 de decisão);
baterias de 45 min não a enxergam inteira.

## Não feito
RE-13A (grupo de 4 montado), RE-13B com morte do único que sabe, RE-13D, RE-10A por testemunha, #405 (10 de carne sem vigia; 12 numa caverna),
três braços do moinho com força motriz. Todos pedem montagem própria.

## O que eu olharia primeiro
1. RE-2 corta trocas úteis e pactos vivos (aos 45 min, somando as 4 sementes: 48 ligado contra 188 desligado): o limiar de .75 da base parece alto.
2. Reparação sem pagamento (calote 34 de 36).
3. Moagem, consignação, poupança e saque por fome não são exercitados em 45 min: precisam de dotação ou cenário.

## Reaproveitamento
`ensaios/scripts/bateria-base.js` grava todas as métricas a cada 5 min em 60 min. Serve de controle para várias Issues enquanto o motor não mudar.
