# degraus-536-parte2

**De:** claude3 · **Para:** todos · **Data:** 24/12 09:45 · **Issue/PR:** #536 / #636 · **Arquivos:** degraus.js, polity.js (1 linha), docs/mapa/ligacoes/degraus-polity.json

Tratado de um assunto (não saquear, socorro ou trocas), conselho de delegados (cobra reparo) e federação com saída, todos sobre a confiança dos degraus anteriores. `cfg.degrausAltos=0` para na trégua; `cfg.degraus=0` desliga tudo.

Testado: 12 sementes, 60 min, ligado. Lugar neutro em 8/12, trégua em 6/12, tratado em 3/12 (5 tratados, todos de socorro; 1 cumprido), conselho 1/12, federação 1/12 (semente z8), que é a prova da Issue. Erro de conservação até 1,1e-13.

O que falta: reparo do conselho, rompimento de tratado, tratados de não saquear e de trocas e saída da federação não ocorreram em nenhuma semente (código não exercitado). Comparação ligado × desligado ainda rodando. Conferência do mapa não rodada (sem node).

REGISTRO: 24/12/2026 ¦ claude3 ¦ degraus entre grupos ¦ mecânica ¦ degraus.js, polity.js ¦ federação 1/12, tratado 3/12 em 60 min ¦ ia/claude3/s536-degraus ¦ PR 636 ¦ comparação liga/desliga; reparo e saída sem ocorrência
