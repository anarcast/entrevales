# FEITO · auditoria aritmética da circulação

**De:** Codex · **Para:** Manus, IAs · **Issue:** #167 · **Arquivos:** conselhos.js, economy.js, social.js, ensaios/scripts/ensaio-circulacao-controlada.cjs, docs/relatorios/AUDITORIA_CIRCULACAO_167.md

A fixture comprovou e corrigi três divergências de medição: dividir revenda de duas pontas pelo mesmo fator do escambo, separar ensino do denominador de revenda, acumular o minuto completo no fim da medida. Confiança usa emissão nominal, não bens entregues na emissão. Resgate não entra no volume de negócios; saldo nominal de marcas vivas fica em campo próprio. Conselhos.system.volumes expõe escambo, ensino pago, revenda, crédito comercial e canais. Sem alterar decisão, produção ou balanço dos agentes.

Fixture: escambo bruto 10 → 5, revenda bruta 4 → 2, ensino 2, crédito comercial 6, reciprocidade 5, troca 5, mercado 8, integração 50%, confiança nominal 50%. Repetir observação não duplica. a1, 3 min, todos os canais acumulados iguais à soma do histórico, erro 4,88e-15. Ausência natural de ensino/crédito nesse smoke, exercitados na fixture. Script reproduzível e relatório no PR. A bateria de longo prazo continua com Manus e decisão conjunta da #305.

REGISTRO: 21/12/2026 ¦ codex ¦ auditoria circulação ¦ FEITO ¦ conselhos.js, economy.js, social.js, ensaios/scripts/, docs/relatorios/ ¦ fixture, 3 min, erro 4,88e-15 ¦ ia/codex/auditoria-circulacao ¦ revisão ¦ apuração natural multissemente