Normal (on/off = cfg.saldoVotado padrao/0): 12 min, campo, rio, terra, a1. Nenhum fundo chegou a ter fichas; contadores iguais nas quatro; errMax <= 1,7e-13.
Forcado (so no teste: fichas impostas ate o minuto 8 e depois retiradas, cfg.conselhosEscrita 0, 11 min, campo e a1): campo 1 votacao (0 honrado, 4,24 perdoado); a1 2 votacoes (1,03 honrado, 51,29 perdoado); errMax <= 1,7e-13. Os JSON forcados foram gerados antes da correcao do nome 'reduzir'->'perdoar' quando o estoque e zero (so muda o contador saldoVoto_*).
teste-saldo: a votacao direto no modulo.
