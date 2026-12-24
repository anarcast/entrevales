# Velas (SPEC Sobrevivência S12, ligação com a cera da #312): desenho

Autor: Claude 2, 24/12/2026. **Só desenho; nada implementado, nada medido.** Os números abaixo são palpites a calibrar.

## Por quê
A cera já sai da colmeia (`cera.js`, estoque `ce`) e quase nada a consome (`selar`). O pavor no escuro (`pavor.js`, S12) só se desfaz com tocha, fogueira (75 px) ou companhia. Falta uma luz **barata, transportável e que dure**, feita da cera, que dê ao apicultor uma razão para ter cera e ao escuro uma resposta que não consome madeira e fogueira.

## O que é
Um bem novo `vz` (vela; `vz` está livre em `economy.js`). Não é ferramenta como a tocha: é **consumível de luz**, vive em `stock` e queima enquanto é usada.

| coisa | valor proposto |
|---|---|
| receita | `vz`: 0,3 de cera `ce` + 0,05 de pavio (algodão `al` ou, na falta, lã `la`; sem pavio a vela não sai) por vela |
| tempo de fabricação | 0,3 min, `craft` com habilidade `k`, perda de material pela mesma regra de `kw/ks` |
| queima | 1 vela queima 6 min de jogo acesas; só gasta se alguém a usa (noite/escuro) |
| raio de luz | 35 px (menor que a tocha, 60, e a fogueira, 75) |
| apaga | com chuva ou vento forte ao ar livre; dentro do abrigo não apaga |
| podridão | `rot` .004 (cera é estável) |

## Onde entra no motor (mudanças pequenas, cada uma com flag)
1. `economy.js`: bem `vz`, receita em `RECIPES`, valor de uso `use.vela` parecido com `use.torch` (linha ~607) mas só se há cera ou vela no estoque. `cfg.velas=0` remove a receita e o uso.
2. `pavor.js` `lit(s,a)`: aceitar vela acesa como luz (hoje só `toolTier(a,'torch')`, fogueira e braseiro). A vela **dentro do abrigo** zera o pavor de quem dorme ali (casa iluminada); ao ar livre vale só para quem a carrega.
3. `fogueiras.js` `lightAt`: acrescentar fontes de vela com raio 35 (só para o efeito de afastar bicho; vela não afasta urso).
4. Consumo: contabilizar a cera/vela gasta em `acc.input` / `acc.lost` como qualquer insumo (memória da conservação: estoque removido sempre lançado).
5. Ligação com a #312: a cera deixa de ser só estoque; a oferta de cera (apiário) passa a ter demanda local. Preço relativo de cera vs. mel é efeito endógeno, sem regra.
6. Medidas: `velaFeita`, `velaQueimada_min`, `pavorEvitadoVela` (minutos de pavor que a vela impediu, estimado), `velaApagada`.

## O que NÃO entra
Nenhum rito, nenhuma norma de luz, nenhum comércio forçado; vela de igreja/rito (ligação com `relig.js`) fica para outra tarefa. Nenhum ofício obrigatório: quem faz vela é quem tem cera e pavio e acha que vale (mesma regra de `consider` das outras receitas).

## Como saber se funcionou (a medir depois, por quem rodar bateria)
- `velaFeita > 0` em partidas com apiário, e `ceraProduzida` não só acumulada.
- Queda de `pavorExposto` e de surtos em quem tem vela, sem aumentar o consumo de madeira.
- Conservação ≤ 1e-8 (observada hoje ≤ 3,7e-13).

## Riscos
- `consider` não normaliza por tempo (ver memória "atos curtos na escolha"): fabricar vela é ato curto de 0,3 min; só avaliar a opção já pode mudar a semente. Medir com várias sementes, em pares, antes de concluir ganho.
- Cera pouca: `ceraProduzida` foi 0 em muitos mundos; a vela pode nunca aparecer sem apiário. Isso é resultado, não falha.