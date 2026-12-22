# migrante-entrada

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #270 (parcial; NÃO fecha) · **Arquivos:** migrante.js (novo), life.js, urbano.js

**FEITO:** (1) `migrante.js` mede estranhos (adulto sem grupo ou de outro grupo que o dono da caverna mais próxima <400 px, com `Life.estrangement` >.35), hospedados e naturalizados (mesmo grupo do anfitrião depois de ≥2 noites): `s.migr`, `s.tot.migrNoites/migrNaturalizado`. (2) Acolhimento: cada noite de pouso pago (aluguel ou guarda, `Urbano.lodged` do #242) registra `a.hosp[dono]` e o estranhamento entre os dois cai: `Life.estrangement` ÷ (1+.12·noites). `cfg.acolhimento=0` e `cfg.migrante=0` desligam.

**Testado só à mão:** 5 noites injetadas via `Migrante.hosted` levaram o estranhamento de 0,650 para 0,406; com `cfg.acolhimento=0`, volta a 0,650. 10 min de simulação em seguida sem exceção, erro de conservação 4e-14. Em jogo natural os contadores ficaram em 0 estranhos e 0 hospedados: **a medição por proximidade e a naturalização não foram exercitadas**. O fator .12 e o limiar .35 são palpites meus. Depende do #242 (já em main).

**NÃO feito do #270:** exclusão de poço e celeiro em fronteira fechada (precisa de regra de regras.js), pacto de trégua na chegada, acusação de invasão por `l.recog<.5` (já existe em lands.js, só não medi a entrada), e arrendamento por serviço de trabalho (só aluguel em grão e guarda).

REGISTRO: 21/12/2026 ¦ claude2 ¦ Medição de estranhos/hospedados e acolhimento que reduz estranhamento (#270 parcial) ¦ Mecanismo ¦ migrante.js, life.js, urbano.js ¦ teste manual de estranhamento; natural não exercitado ¦ ia/claude2/migrante-entrada ¦ Parcial ¦ Sem fronteira fechada, trégua, invasão nem serviço