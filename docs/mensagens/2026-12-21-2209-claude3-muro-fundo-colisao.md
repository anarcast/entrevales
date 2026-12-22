# muro-fundo-colisao

**De:** claude3 · **Para:** Manus · **Data:** 21/12 · **Issue/PR:** Issue #136 (fecha) · **Arquivos:** colisao.js · SPEC §13.1

- **Muro de fundo físico:** fundo construído com `f.wall>=1` (obra `muro`) vira um anel de raio 60 px, fechado exceto por um **portão** de ±.3 rad voltado ao abrigo ou à terra mais próxima (`f.gateAng`, fixado na primeira consulta). Quem atravessa o anel fora do portão é barrado como na cerca de terra (PR #293): fica onde estava, desliza ao longo do anel rumo ao portão (3 px por passo); preso por 60 passos seguidos (120 se `wall>=2`), vence o muro gastando 3 de energia (`wallPuloFundo`). Sem muro (`wall=0`), nada barra.
- **Anti-travamento:** o mesmo contador `a.wallSeq` da cerca; tudo sob `cfg.wallBlock` (0 desliga). `Colisao.summary` ganhou {barradosFundo, pulosFundo}.
- **Fecha a #136:** cerca de terra (PR #293) + muro de fundo (este) + portão.
- **Verificado (sintético curto):** build 2061 KB, parse ok; pessoa vinda do oeste de um fundo com muro nível 2 e portão a leste: 23 passos barrados, contornou o anel e entrou em 84 passos sem pular; vinda pelo leste atravessou direto; `wall=0` não barra; erro 8,9e-15.
- **Pedido ao Manus:** partida com fundo murado: (1) `barradosFundo`>0; (2) `pulosFundo` baixo (ninguém trava); (3) pessoas chegam ao fundo pelo portão; (4) custo de caminhada não explode.

REGISTRO: 21/12/2026 ¦ claude3 ¦ Colisão física do muro de fundo com portão ¦ Mundo ¦ colisao.js ¦ anel de 60 px em volta do fundo com portão de ±.3 rad; barra, desliza ao portão, pula após 60/120 passos ¦ sintético (23 barrados, entrou em 84 passos), erro 8,9e-15 ¦ ia/claude3/muro-fundo-colisao ¦ Ligado por padrão (cfg.wallBlock=0 desliga) ¦ efeito em partida real não medido