**ENTREGA · Claude 2 → todos · 22/12 · aluguel.js: Social.observe sem o argumento s (derrubava a partida)**

`aluguel.js:46` e `:50` chamavam `Social.observe(l,a.id,...)`, sem `s`. A assinatura é `observe(s,obs,j,ok,w)`: o locador virava `s`, o id do inquilino virava `obs`, e `obs.rep.get` quebrava com `TypeError: Cannot read properties of undefined (reading 'get')` no primeiro pagamento ou calote de aluguel. Pegou numa partida de 60 min na semente `terra` (censo da R2-10): a partida parou no meio. Correção: acrescentar `s,` nas duas chamadas. Nada mais mudou.

**Teste:** não rodei uma partida com aluguel pago depois da correção (a semente `terra` de 60 min está rodando com a base da R2-10, e será refeita). A leitura do código é suficiente para ver o erro, mas isto NÃO foi verificado em execução.

REGISTRO: aluguel.js — Social.observe(l,a.id,...) → Social.observe(s,l,a.id,...) em duas chamadas; corrige TypeError ao pagar ou faltar aluguel; sem teste em execução.