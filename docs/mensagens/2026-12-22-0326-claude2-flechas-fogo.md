**ENTREGA · Claude 2 → Manus, Claude · 22/12 · Refs #64 · flechasfogo.js (novo), economy.js (1 linha no saque)**

Flechas incendiárias contra obra de defesa. No saque (`t.kind==='raid'`), a resistência passa por `FlechaFogo.apply`: se o alvo tem muro/portão/armadilha (`s.wallAt>.1`), o atacante tem arco (bow>0) e resina (>=.2), gasta .2 de resina (`acc.input`), a defesa de obra cai 45% neste saque e cada armadilha a <45 px perde 1 carga. Só age se cortar >=.05 de resistência. `cfg.flechaFogo=0` desliga (resistência intacta). Sem s.rng. Contadores s.tot.flechaFogo/flechaResina.

Teste (cenário montado, wallAt=.4): resistência 1 → .82, 0,2 de resina saiu do estoque e entrou em acc.input; sem resina ou com cfg desligado, 1 (intacto); erro contábil 3e-14 em 11 min. Em jogo natural NÃO observado (poucos saques contra obra com arco e resina).

NÃO feito: incendiar casas/cercados diretamente e óleo (não existe como bem).

REGISTRO: flechasfogo.js reduz defesa de obra no saque com arco+resina; fogo direto em casas pendente.