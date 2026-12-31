# A cabeça do planejador (RF-14)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
O plano do fundo passa a depender de quem planeja. A pessoa olha o que sabe do estoque, a fome que viu, os pedidos que ouviu, o que ela mesma quer e por quanto tempo à frente costuma pensar. Quem foi ao fundo e voltou de mãos vazias conta isso a quem planeja quando os dois se encontram; assim, comida que acabou continua urgente. A janela do fundo mostra com o que ela se preocupa, por quê, e o que fez desta vez.

## Como
- `cabeca.js` (novo): acredito, falta × importância, quero, posso, deu certo.
- Pode pedir produção, ir perguntar, propor reserva ou não pedir nada. Trata de 1 a 3 assuntos por vez, conforme a sobrecarga, e pensar toma tempo.
- Três minutos depois confere que parte da falta cada medida resolveu.
- `Cabeca.diferenca` diz qual traço explica dois planos diferentes.
- Ganchos curtos em `conselhos.js`, `social.js`, `economy.js` e `app.js`.

## Testes (`ensaio-cabeca.cjs`, serra, campo e rio)
- Mesmo fundo e mesma hora: cinco pares de planejadores pedem coisas diferentes, e a causa é achada em todos (repartir, gosto, medo, objetivo, notícia).
- Conchas muito retiradas contra comida que acabou: a conta antiga pedia conchas; a cabeça pede frutas.
- Medida que não resolve perde força; com tudo farto, não se pede nada.
- `cfg.cabeca=0`: idêntico a `main` (campo, 7 min). Estoque conservado (~1e-14).
- Partida de 10 min com o plano forçado, uma por mundo: medições de membro com fome 3% contra 7% (serra) e 3% contra 12% (campo). Amostra pequena, não prova melhora.

## O que fica de fora
- Castigo aceito (moral) e o que a pessoa esconde não entram na conta; o desvio continua como era.
- Objetivos de médio e longo prazo vêm na #732. Pedidos de outros tipos, na #733.

REGISTRO | Claude 1 | 2026-12-30-2332 | cabeca-planejador | A cabeça do planejador (RF-14) | #731
