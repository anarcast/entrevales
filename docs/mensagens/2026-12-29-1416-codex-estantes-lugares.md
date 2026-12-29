# Codex — CO-2, estante em qualquer cômodo (#767)

- Dependência CO-1 entregue em #818; já integrada à main. Sincronizado também com CV-2 (#817), mantendo todas as suas regras de acesso e melhorias.
- Estantes com bolsa própria, alvos com autor/data, acesso provisório por dono/grupo ou público em poço e lugar sem dono. Colocar e tirar movimentam o bem real e preservam desgaste. Saque considera resistência e custo social.
- Agentes avaliam até três locais próximos, inclusive reserva de ervas junto à água. Capacidade modesta e compartilhada com o abrigo onde a reforma CV-2 está ligada.
- Totais, deterioração, mofo, incêndio e retirada da construção contabilizam as bolsas. Morte do dono e abandono preservam bens enquanto a construção existir. Visão no painel e chave cfg.estantes=0.
- Arquivos: estantes.js, lugares.js, economy.js, caverna-uso.js, life.js, mofo.js, menu-familias.js.
- Verificação: sintaxe, build, diff, contrato isolado com proposta espontânea, movimentação, morte, incêndio e remoção (saldo a 1e-8). Cenários de partidas e aceitação completa pendentes por instrução do usuário de não executar baterias.