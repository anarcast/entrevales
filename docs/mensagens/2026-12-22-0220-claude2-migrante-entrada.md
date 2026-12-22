# migrante-entrada

**De:** claude2 · **Data:** 22/12 · **Issue/PR:** Refs #270 (D9; parcial; NÃO fecha) · **Arquivos:** migrante.js, social.js (1 linha em raidCost)

**FEITO:** **trégua de chegada.** Quem dorme sob o teto de um anfitrião (`a.hosp[anfitrião]`, já registrada por `Urbano.lodge`) vira hóspede dele: o anfitrião e os do mesmo grupo dele pagam mais para atacá-lo. `Migrante.truce` soma `.5·min(1, noites/3)` ao custo do saque (`raidCost`, social.js, uma linha ao lado de `Protecao`/`Polity`). Quem é de outro grupo não é afetado (a trégua é do teto, não do hóspede inteiro). `cfg.migranteTruce=0` desliga.

**Medido (1 semente, campo):** sem hospedagem 0; 1 noite .167; 3 ou mais noites .5; mesmo grupo do anfitrião .167 (1 noite); outro grupo 0; `raidCost` do anfitrião contra o hóspede 0,386 sem a trégua e 1,036 com ela (a diferença é maior que .5 porque `Polity.raidPenalty` age depois). 15 min naturais: sem exceção, erro 2e-14, 4 consultas de trégua, 0 noites registradas (ninguém dormeu fora do próprio abrigo no teste).

**NÃO feito do #270:** exclusão de poço/celeiro para estranho (já coberta por `waterAllowed`/reconhecimento de terra em lands.js e agua.js, não mexi); acusação de invasão e sua medida; pagamento do aluguel por serviço além do turno de guarda que `lodge` já faz. Por isso não fecha.

REGISTRO: 22/12/2026 ¦ claude2 ¦ Trégua de chegada do hóspede (D9/#270 parcial) ¦ Mecanismo ¦ migrante.js, social.js ¦ custo do saque .39→1.04 em cenário montado; 15 min sem erro ¦ ia/claude2/migrante-entrada ¦ Parcial ¦ acusação de invasão, serviço pago