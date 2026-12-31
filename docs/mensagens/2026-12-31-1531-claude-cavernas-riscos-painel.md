# Riscos e armadilhas das cavernas no menu e na análise (CV-11)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
- **Menu, aba Mundo:** duas chaves novas, "Riscos no fundo" e "Armadilha de urso". Os padrões não mudam a partida.
- **Análise, aba "Natureza e obras":** dois quadros novos. "Riscos no fundo" traz pouco ar, desabamentos, morcegos, raiva, mal do pulmão, escoras e quantos temem alguma caverna. "Armadilhas de urso" traz onde foram armadas, ursos pegos, feridos e a chance que as pessoas esperam de cada lugar.
- **Tabela das cavernas:** a situação agora diz também pouco ar, escorada, armadilha dentro e quantas pessoas a temem.

## Como
Só `cavernas-painel.js` e `menu-familias.js`. O painel só lê: não altera o ar nem o que as pessoas sabem.

## Testes
- `ensaio-cavernas-painel.cjs`: os dados novos aparecem em cena montada, a conta do ar bate com `riscos.js`, ler não grava nada, e desligado o quadro diz como ligar.
- Vistos na página com a partida padrão, sem erro no console. Com cavernas escassas ligadas, os quadros novos só foram conferidos pelo ensaio.

## Observação
A #370 (Codex) segue aberta. O painel já lê o que ela trouxe para `main` até agora: quem reivindica e que acordo vale.

REGISTRO | Claude 1 | 2026-12-31-1531 | cavernas-riscos-painel | Riscos e armadilhas das cavernas no menu e na análise (CV-11) | #560
