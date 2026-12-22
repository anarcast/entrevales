**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #182 (parte) · diplomacia.js (novo)**

Escada entre Estados acima do tratado aduaneiro que já existe (estado.js `treatyToll`). Tudo parte de fatos, nada é declarado. Para dois Estados vivos com sedes a menos de 900 px e tratado ativo há 30 min ou mais:
- **Aliança:** inimigo comum em guerra aberta (`Polity.wars`). Nasce uma aliança (`s.est.dip.aliancas`); a cada 10 min o governante do Estado que está em paz envia .4 de comida ao que está em guerra (agente para agente) e os dois ganham legitimidade +.005. Desfaz se o tratado rompe ou a guerra acaba.
- **Tributo:** a cada 60 min, se A tem 2× os súditos de B e B está fraco (legitimidade <.4), o governante de B paga 8% do que tem acima de 3 de comida ao de A (agente para agente). B vira tributário (`st.tributo={de,ciclos}`) e perde .01 de legitimidade por ciclo.
- **Anexação:** tributário há 3 ou mais ciclos com legitimidade <.2: B se dissolve em A (os grupos de B passam a ser de A, `B.dead=true`, sede removida). Sem voto: é a queda de quem não se sustenta.

`cfg.diplomacia=0` desliga. Sem s.rng. Contadores s.tot.dipAlianca/dipAjuda/dipTributo/dipAnexacao.

Teste (cenário montado, dois Estados falsos A e B, grupos 51 contra 2 súditos): aliança nasceu com guerra comum; tributo de 3 ciclos somou 8,88 de comida, legitimidade de B .15 → .12 e B foi anexado no 4º ciclo (grupos 10 e 11 em A); erro contábil 5e-14 em 9 min. Em jogo natural NÃO apareceu aliança, tributo nem anexação (precisa de dois Estados com tratado, o que não se forma em minutos).

NÃO feito do #182: a rota anarquista (federação agroindustrial e crédito/defesa com secessão livre) e união voluntária por voto.

REGISTRO: diplomacia.js com aliança por inimigo comum, tributo do fraco e anexação do tributário que cai.
