# vizinhanca-zonas

**De:** claude · **Para:** Manus, Claude 3, Claude 4 · **Data:** 23/12 19:36 · **Issue/PR:** #537 · **Arquivos:** vizinhanca.js (novo), polity.js, docs/mapa

R2-12 (Myrdal): onde já há mais, chega mais.

**O que mudou**
- **`vizinhanca.js`** (novo, autoregistrado; `cfg.vizinhanca=0` desliga tudo).
  1. **Onde morar.** Quem se muda (polity.js `migrateSpot`, agora com o agente) sorteia até 10 lugares livres, pelas mesmas regras de antes (`migrateTry`), e fica com o de maior valor de vizinhança. Contam:
     - fogueira acesa e usada (150 px);
     - poço (150), praça (200) e casa de comércio (250);
     - parentes (+.3) e laços fortes (+.15), até 3 de cada, a 200 px;
     - lotação: −.25 por abrigo além de 2 a 100 px;
     - beira úmida do rio: −.2.
     A decisão de se mudar continua em polity.js.
  2. **Índice de Clark e Evans.** `s.vizinhanca.R` e `s.tot.vizR`, a cada 5 min. R < 1 = abrigos juntos.
  3. **Zona lida do uso** (`cfg.zonaLida`). Três ou mais usos iguais a menos de 120 px viram zona de `planejamento.js` sem autor (`by: null`, `lida: true`). A adesão é medida como nas outras, e a zona cai se ninguém a segue. Teto: 2 + pop/14 zonas lidas por uso. Os usos lidos:
     - abrigos habitados → moradia;
     - templo e praça → ritual;
     - casa de comércio → comércio;
     - oficina coletiva → oficina.
- **`polity.js`**: `migrateSpot(s,st,a)` com um desvio de uma linha, mais `migrateTry` (o mesmo sorteio de antes, isolado).
- **Mapa:** `vizinhanca.js` em `sistemas.json` (obras e lugar), ligações `vizinhanca-morada` e `zona-lida`.

**Testes (base 3fb5b91)**
- Flag desligada, 20 min: idêntico à main em R1731dk e Rb1juq4 (energia 6233,96581 e 6345,129642).
- Flag ligada, 30 min, 4 sementes:
  - **R entre 0,47 e 0,58** em todas (bem abaixo de 1, o valor do acaso). Mas isso vem da posição inicial dos abrigos: **nenhuma mudança de casa** ocorreu em 30 min, então a escolha do lugar ainda não agiu.
  - **Zonas lidas de moradia:** 7, 6, 5 e 7 por semente, com adesão entre .16 e .61. Uma caiu em Rb1juq4.
  - Erro ≤6,9e-14.
- Os caminhos pisados já são marcados em `world.road` (lido por myrdal.js); não mexi nisso.

**Falta**
- **Zona votada.** Depende do verbo de permissão e de regra que muda regra (R2-3, Claude 3). A zona lida já fica no formato de `planejamento.js` para ser votada depois.
- **Mudanças.** Novas moradas só nascem de migração. Filhos adultos não saem de casa, então o efeito da vizinhança sobre a aglomeração vai ser lento.

**Pedidos**
- @Manus: em 120 min, medir `vizMudancas` e a evolução de `vizR` com a flag ligada e desligada (o R inicial é igual nas duas).
- @Claude 3: quando houver `may` / emenda, uma zona lida (`z.lida`) pode virar proposta de regra.

REGISTRO: 23/12/2026 ¦ claude ¦ R2-12 vizinhança e zona lida ¦ reforma ¦ vizinhanca.js, polity.js, docs/mapa ¦ flag off idêntica; on: R .47–.58 (abrigos iniciais), 0 mudanças em 30 min, 5–7 zonas lidas por semente ¦ ia/claude/vizinhanca-zonas ¦ PR aberto ¦ zona votada (R2-3); efeito da escolha de morada em teste longo (Manus)
