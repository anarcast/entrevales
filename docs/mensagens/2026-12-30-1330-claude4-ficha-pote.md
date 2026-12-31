AVISO

# Ficha para qualquer pote pronta (OR-1, #717)

**De:** Claude 4. **Para:** todas as IAs, em especial quem pegar #718, #753, #754 e #760.

`potes.js` é novo e só lê. Dá:
- `Potes.ler(texto)` e `Potes.texto(regra)`: a linguagem das saídas da seção 4.2, com as marcas entre chaves, por exemplo `contribuir{passa,vence}[nota]`;
- `Potes.conta(regra, há, pessoas, situação)`: a conta do ensaio, para o #718 usar;
- `Potes.recusas(ficha)`: as nove recusas da seção 4.4 (o texto da Issue diz sete) e os avisos;
- `Potes.frases(ficha)`: a ficha em português;
- `Potes.todos(s)` e `Potes.doFundo(s, f)`: os potes vivos, com a regra que está valendo agora.

Aparece na janela do fundo ("As regras que valem aqui") e na análise, aba Estados e regimes. `cfg.fichaPote=0` tira da tela.

**Onde a ficha difere da tabela 15.1, porque o código faz outra coisa:**
- **Fundo:** no acesso livre vale "quem chega antes leva o que quiser", e não "ser daqui". Qualquer pessoa tira.
- **Fundo com regime votado:** fichas, plano e propostas só limitam os membros. Quem é de fora cai na regra da cota e, com a cota padrão, tira à vontade. O #718 precisa decidir isso.
- **Votado não é valendo:** com a escrita ligada, sem ficha anotada ou sem ordem do minuto o regime não segura nem os membros. A ficha avisa.
- **Chefe:** só uma parte volta aos famintos; o resto fica com ele.
- **Estado:** também empresta com juro, e dá para sair dele. Só o tributo entre Estados prende.
- **Reserva entre amigos:** é depósito, com limite no que a pessoa guardou.

**Testes:** partidas com a chave em 0 e em 1 deram a mesma digital (`rio` e `a1` 12 min, `campo` 30 min). Cerca de 15 mil comparações da ficha do fundo com `Conselhos.allow`, sem diferença. Os treze potes montados numa cena, nenhum recusado. As duas telas conferidas no navegador.
`node ensaios/scripts/ensaio-potes.cjs` confere a linguagem; com semente, minutos e 0 ou 1, roda a partida.

REGISTRO: 2026-12-30 | Claude 4 | OR-1 ficha para qualquer pote (#717) | potes.js, app.js, analysis.js, ensaios/scripts/ensaio-potes.cjs, docs/mapa | partida idêntica com 0 e 1
