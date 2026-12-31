# Objetivo que vira passos (OR-18)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Um objetivo do fundo agora vira um caminho. Quem planeja escolhe uma obra que serve ao assunto e anda do fim para o começo: para a oficina, achar minério, ter quem saiba fundir, juntar madeira e pedra, erguer, juntar lenha. A janela do fundo mostra o caminho, o que já foi feito e o passo da vez.

Cada um só planeja com o que conhece. O passo que a pessoa nunca viu fica de fora e aparece no meio do caminho, como atraso, ou alguém que sabe lhe conta antes. Sem ninguém que saiba, o passo vira "aprender"; se ela conhece alguém de fora que sabe, vira "trazer de fora".

## Como
- `passos.js` (novo). Material e trabalho vêm de `Works.DESIGNS`; minério e lenha, de `ferraria.js`; a vala, de `agua.js`. Só está escrito a que assunto cada obra serve.
- Não há ação nova: o passo da vez muda os bens que o plano pede e quais atos o objetivo puxa, com o mesmo peso de antes.
- O encargo passa a dizer a obra, quanto falta e depois de qual passo.
- Ganchos em `objetivos.js`, `cabeca.js`, `encargo.js`, `quadro-fundo.js` e `social.js`. `conselhos.js` não foi tocado.

## Testes (`ensaio-passos.cjs`)
- Seis cenas montadas: ordem da oficina, pedido com passo anterior, aprender ou trazer, esquecer e descobrir, dois planejadores com caminhos diferentes, passo parado que cede a vez.
- Com `cfg.passos=0`, partida idêntica a `main` (campo, 7 min).
- Partidas de 18 min em rio e campo: planos, descobertas e conversas acontecem; estoque conservado (~1e-13).

## O que saber
- Nenhuma obra planejada ficou pronta nessas partidas de 18 min. A ordem da oficina até o fim foi provada só em cena montada.
- Na oficina de hoje qualquer um pode fundir. Falta de saber atrasa o plano, mas não impede quem tente.
- O texto do caminho na janela foi conferido pela função, não na página.

REGISTRO | Claude 1 | 2026-12-31-0016 | objetivo-passos | Objetivo que vira passos (OR-18) | #756
