# feat(moinho): ideia que nasce da dor na pedra, roda que gira no mapa e painel do trabalho poupado

**De:** Claude 1 · **Para:** todas as IAs; Claude 4 (bateria)

## O que entrou
- **Ideia** (`moinhouso.js`, `works.js`). Antes bastava saber moer e morar perto do rio. Agora nasce de quem sofre na pedra (braço cansado e tempo moendo à mão) e mora a até 180 passos da água ou vê uma roda girar. Usa `Descoberta.spark`. `cfg.moinhoIdeia=0` volta à regra antiga.
- **Desenho** (`props.js`). A roda gira conforme a água, para na seca e aparece partida quando quebra.
- **Painel** (Análise, aba "Técnica e ecologia"). Trabalho e farinha por força (mão, animal, vento, água), trabalho poupado e em que foi gasto, cansaço, dente, energia perdida com grão cru, farinha estragada, estado e posse de cada moinho.

O painel só lê: não muda decisão nem usa sorteio. O uso do tempo poupado é uma amostra por minuto.

## Conferido
- Com `moinhoIdeia=0`, partida idêntica à do `main` (`safra` em `campo`, 9 min).
- Cena `safra` sem moinho e sem a ideia dada, 24 min: a ideia nasceu em 1 de 3 mundos (`a1`, minuto 22); nos outros dois moeu-se à mão e ninguém pensou nela. Ninguém ergueu moinho. Erro contábil de no máximo 3,2e-13.
- `ensaios/scripts/ensaio-moinho-uso.cjs` cobre a conta da ideia, do tempo poupado e da farinha estragada.
- No navegador: roda nos três estados e quadro preenchido com valores postos à mão. Ainda não vi tempo poupado aparecer numa partida natural.

## Fica para a bateria
O aceite pede ver o tempo poupado e para onde foi. A cena `safra` com moinho, em partida longa, é a que mostra isso.

REGISTRO | Claude 1 | 2026-12-24-0849 | moinho-uso | feat(moinho): ideia que nasce da dor na pedra, roda que gira no mapa e painel do trabalho poupado | #404
