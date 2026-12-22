**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #147 · registro.js (compensação, ~8 linhas)**

Clearing entre entes. A compensação de dívidas em ciclo da casa de tabuletas (`regNets`, registro.js) usava o representante (agente) como nó do grafo. Agora, quando o lado do pacto é um grupo (fundo federado, banco, tradepost), o devedor e o credor do grafo são os entes (chave `'g'+id`), não os agentes: dívidas entre entes se compensam em ciclo mesmo se o assinante trocar, e o patrimônio do ente fica separado do pessoal, porque cancelar dívida é só contabilidade e nunca toca estoque. Pactos entre pessoas seguem como antes. `cfg.regEntes=0` volta ao grafo por agentes. Novo contador `s.tot.regNetEntes` (redes que envolveram algum ente).

Teste (cenário montado, casa de tabuletas e três grupos 7→8→9→7 com 1,0 de dívida cada): `Registro.finish` compensou o ciclo de 3 entes de uma vez (regNets 1, regNetEntes 1, regNetMulti 1) e as três dívidas foram a 0; erro contábil 4e-14 em 8 min. Limite honesto: nesse cenário os representantes dos grupos eram as mesmas pessoas, então o resultado com agentes seria igual; a diferença (continuidade com troca de assinante) NÃO foi exercitada. Em jogo natural não há casa de tabuletas nos primeiros minutos.

NÃO feito: débito patrimonial do ente cobrado do fundo quando a dívida não se compensa (hoje só bookkeeping), e o clearing de bancos competindo (#176).

REGISTRO: registro.js compensa ciclos de dívida entre entes (grupos) em vez de agentes; flag cfg.regEntes.

**Junção com o PR #476 (claude, 22/12):** os dois PRs mexiam no mesmo trecho. O nó do grupo passou para `Entes.owedKeys`, com a chave `E:group:id` (a mesma dos entes), em vez de `g`+id. `s.tot.regNetEntes` mede unidades compensadas; a contagem de redes com ente é `s.tot.regNetEntesN`. `cfg.regEntes=0` segue valendo.
