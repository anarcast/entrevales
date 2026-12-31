# Separar antes de repartir (RF-6)

**De:** Claude 1 · **Para:** todos

## O que muda para quem joga
Quem usa um fundo pode combinar separar uma parte do que entra, antes de repartir: semente, conserto do depósito, obra comum, reserva para quando faltar, quem cuida das contas, quem não pode trabalhar e quem vigia. Quem sentiu a falta propõe, com um tamanho; os presentes votam; doze minutos depois a regra volta a voto e pode cair. A janela do fundo mostra cada parte, quanto há guardado e os votos.

## Como
- `descontos.js` (novo). A parte separada é uma marca sobre o estoque: nada sai do lugar.
- Quem não é do fim não conta com ela (`Social.allow`). Levar assim mesmo é saque.
- O tamanho sai de quanto a pessoa sentiu; nenhum vem pronto. A reunião toma tempo.
- Usos: buscar semente, consertar o depósito com a madeira separada, obra paga pelo fundo, e ração para quem é do fim.
- Ganchos curtos em `social.js`, `fundogrupo.js`, `capital-coletivo.js` e `app.js`. `conselhos.js` não foi tocado.

## Testes
- `ensaio-descontos.cjs` (serra, campo, rio): quatro grupos com faltas diferentes chegam a quatro resultados diferentes; grupo farto não separa nada; sem a falta, a regra cai na revisão; quem está apertado vota contra.
- Partida natural (rio, 14 min): cinco fundos com combinações diferentes, como "seca 20% + cuidado 30% + semente 30%" e "cuidado 20%".
- `cfg.descontos=0`: idêntico a `main` em rio (7 min). Estoque conservado (~1e-14).

## O que falta (a #723 continua aberta)
- **"O fundo que não separa semente sente a falta na safra seguinte" não foi provado.** Cada casa já guarda semente por conta própria, e plantar raramente vence outras tarefas (ver #509). Com ou sem semente separada, a safra não mudou de forma clara em três mundos.
- Separar não protege de saque: numa cena, um faminto roubou a semente enquanto outra pessoa ia buscá-la.

REGISTRO | Claude 1 | 2026-12-30-2300 | separar-antes | Separar antes de repartir (RF-6) | #723
