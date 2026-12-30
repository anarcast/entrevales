# Codex — RF-20, estantes e fontes do fundo (#737)

- As estantes são suportes de argila dentro da casa de tabuletas existente, com sete assuntos. Escrita e leitura são tarefas presenciais, com custo real de materiais, tempo e deslocamento; validade física e data de cada relato são mantidas.
- Cada agente conserva até oito fontes por assunto, ponderadas por procedência, confiança individual, idade e retransmissões. Conferência presencial atualiza a confiança; estoques e decisões do fundo usam a mistura. O painel da casa apresenta pesos por assunto e as ofertas/procuras registradas.
- Arquivos: registros-fundo.js, relatos.js, busca-informacao.js, escrita-relatos.js, conselhos-escrita.js, app.js, menu-familias.js.
- Verificação: contrato isolado de fontes, estantes, decaimento, observação direta e flag; sintaxe, diff e build. Sem bateria de testes. Aceite emergente com grupos parecidos pendente; consulta coletiva RF-21 e uso completo do mapa RF-22 são integrações das próximas peças.
- Dependência: PR #829 (RF-13); integrar este depois dele.

REGISTRO: RF-20 implementado com fontes mistas, suportes físicos e painel; abrir PR #737.