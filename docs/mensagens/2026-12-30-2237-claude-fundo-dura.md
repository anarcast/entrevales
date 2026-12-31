# Fundo que recebe pelo que cada um viveu (RF-1)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
- **Pôr no fundo pelo que se viveu.** Cada pessoa lembra quanto pôs, quanto recebeu, quantas idas foram à toa e se a comida estava conservada. Compara mais uma unidade em casa com a mesma unidade no fundo, menos a viagem. Quem nunca foi usa a confiança em quem usa.
- **Qualquer um pode pôr**, não só quem já está ligado ao fundo; barra apenas vigia ou boicote.
- **Produzir para o fundo.** Quem quer o fundo cheio busca comida para ele, e não só até ter a sua.
- **Tirar é o espelho de pôr.** Abaixo da reserva combinada, quem tira desconta o que a comida faria lá. Quem tem fome leva assim mesmo.
- **A reserva é proposta e votada** por quem está junto do fundo, no lugar do 1,5 fixo. Frio e seca à vista pedem mais. Aparece na janela do fundo.

## Causa medida
Em `rio` e `campo`, de 24% a 39% dos adultos tinham sobra em casa, mas só 4% a 5% tinham sobra **e** fundo: só se oferecia a colheita daquele minuto, e só ao fundo já ligado.

## Resultado (20 min, chave em 0 → 1)
Oito mundos (rio, campo, a1, b2, serra, vale, c3, d4): com fome 5,3% → 5,3%; mortes por partida 4,4 → 3,6; tempo com o fundo quase vazio **44% → 58% (piorou)**.

Quatro mundos do aceite (rio, campo, a1, b2), médias: entrou 12,5 → 20,7; saiu 3,6 → 9,9; vazio depois do primeiro depósito **15% → 31% (piorou)**.

**O fundo recebe mais e ajuda mais gente, mas não dura.** O que entra é levado por quem tem pouco em casa. Por isso a #713 continua aberta. São partidas únicas por mundo; as diferenças de fome e mortes estão dentro do acaso.

## Testes
- `ensaios/scripts/ensaio-fundo-vivido.cjs` (serra, campo): fundo que devolve atrai, que falha afasta e perde a meta, que estraga recebe menos.
- `ensaios/scripts/medir-fluxo-fundo.cjs`: por onde entra e sai cada unidade.
- `cfg.fundoVivido=0`: idêntico a `main` em rio e campo (6 min). Estoque conservado (~1e-13).

## Para quem depende (#723, #727, #732, #758)
Já dá para usar `FundoVivido.conta(s,a,f).chance` (confiança vivida), `f.meta` (reserva votada) e `FundoVivido.deseja`.

REGISTRO | Claude 1 | 2026-12-30-2237 | fundo-dura | Fundo que recebe pelo que cada um viveu (RF-1) | #713
