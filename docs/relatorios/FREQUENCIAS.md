# Frequências espontâneas em Entrevales

17/12/2026 · Observação sem intervenção

## O que a duração muda

Nos 12 vales da bateria principal, uma observação encerrada no minuto 30 teria perdido todas as retribuições, todas as reuniões de templo com pelo menos três presentes, o único minuto com produção entregue sob cativeiro, a mudança para uma casa abandonada e a única guerra. A primeira captura já tinha ocorrido no minuto 30. Acompanhar o que aconteceu depois dela foi importante para distinguir o vínculo de uma entrega efetiva.

| Evento | Vales até 30 min | Vales até 60 min | Ocorrências até 60 min |
|---|---:|---:|---:|
| Banquete oferecido | 3 | 8 | 24 |
| Participação com recebimento de comida | 1 | 5 | 17 |
| Retribuição | 0 | 3 | 6 |
| Guerra iniciada | 0 | 1 | 1 |
| Captura | 1 | 1 | 1 |
| Minuto com entrega forçada | 0 | 1 | 1 |
| Mudança de casa | 0 | 1 | 1 |
| Compensação | 0 | 0 | 0 |
| Redistribuição | 0 | 0 | 0 |
| Rito encerrado no templo | 1 | 8 | 37 |
| Rito encerrado com pelo menos três presentes | 0 | 3 | 8 |

As duas colunas de duração observam os mesmos vales. Não são amostras independentes. Com 12 vales, uma ocorrência a mais muda a proporção em 8,3 pontos percentuais. As frequências descrevem esta bateria. Um zero não demonstra impossibilidade.

## Onde o processo parou

- **Guerra.** Os 12 vales tiveram rixas em algum fechamento de minuto. Só três chegaram a uma situação em que dois grupos atendiam às condições para considerar a declaração, em 18 verificações. Houve seis votações, todas no vale 05, e uma declaração no minuto 60. Não há tempo de acompanhamento suficiente nesse vale para estimar a duração da guerra.
- **Captura.** Houve 147 chamadas depois de saques próximos. Dessas, 47 passaram pelas condições básicas de vínculo e saque e três chegaram ao sorteio após os testes de força e subsistência. No vale 05 houve captura no minuto 30 e fluxo forçado de 1,297 unidade no 32. A guerra começou depois. Os dois eventos não demonstram uma relação causal.
- **Banquetes.** Houve 24 banquetes em oito vales. Cinco vales registraram alguém recebendo alimento e três tiveram retribuição. Os seis pagamentos somaram 7,126 unidades. Quatro deles ocorreram no mesmo vale. Pagamentos podem ser parciais, portanto dividir pagamentos por banquetes não mede a probabilidade de uma dívida ser quitada.
- **Templos.** Dez vales tiveram templo. Houve 103 ações individuais de participação em nove vales. No encerramento de cada rito o motor conta apenas participantes vivos ainda próximos. Dos 37 ritos encerrados, 16 tinham uma pessoa, 13 tinham duas e oito reuniram de quatro a seis. O primeiro com três ou mais foi no minuto 40. A contagem exclui reuniões ainda abertas e rituais fora do templo.
- **Redistribuição.** Houve fundo construído em 454 dos 720 fechamentos de minuto, distribuídos pelos 12 vales. Em nenhum fechamento havia um fundo construído com ao menos 0,2 unidade de comida, o mínimo da ação. A opção de redistribuir nunca entrou na decisão. O saldo de fim de minuto não exclui depósitos e retiradas entre medições.
- **Compensação.** Nenhuma dívida de sangue foi aberta. Uma morte precisa ter agressor vivo, sem parentesco com a vítima, e a vítima precisa ter parentes ou aliados adultos elegíveis. Não foi possível estimar a chance de pagamento dada uma dívida.
- **Instalações.** A opção de instalar entrou em 851 avaliações nos 12 vales, sem conclusão registrada. Esse é o ponto mais claro para investigar preferência por outras tarefas, deslocamento e interrupções. Recolha e reparo dependem de instalações. Cada avaliação é uma alternativa num plano, não uma tentativa independente.
- **Criação animal.** Não apareceu rebanho em cercado nos fechamentos. Houve sete tarefas de domesticação concluídas, mas essa tarefa não informa o resultado pelo retorno numérico. Para acompanhar sucesso use também o contador tamed e o estado do animal. Não houve opção de abate.

## Registro por vale

Os nomes completos começam com `observacao-`. A coluna de ritos registra reuniões encerradas e, entre parênteses, quantas tinham pelo menos três participantes.

| Vale | População final | Banquetes | Retribuições | Ritos (3+) | Capturas | Guerras | Avaliações de instalação |
|---|---:|---:|---:|---:|---:|---:|---:|
| 01 | 69 | 0 | 0 | 7 (3) | 0 | 0 | 63 |
| 02 | 78 | 0 | 0 | 1 (0) | 0 | 0 | 39 |
| 03 | 66 | 1 | 0 | 4 (0) | 0 | 0 | 41 |
| 04 | 64 | 2 | 0 | 5 (0) | 0 | 0 | 95 |
| 05 | 77 | 0 | 0 | 0 (0) | 1 | 1 | 47 |
| 06 | 74 | 5 | 4 | 6 (3) | 0 | 0 | 76 |
| 07 | 61 | 2 | 0 | 6 (0) | 0 | 0 | 105 |
| 08 | 62 | 3 | 1 | 5 (2) | 0 | 0 | 27 |
| 09 | 76 | 5 | 1 | 0 (0) | 0 | 0 | 108 |
| 10 | 67 | 0 | 0 | 0 (0) | 0 | 0 | 108 |
| 11 | 69 | 3 | 0 | 3 (0) | 0 | 0 | 68 |
| 12 | 83 | 3 | 0 | 0 (0) | 0 | 0 | 74 |

## Opções e execução

A opção entra quando o agente a avalia. Execução é uma tarefa que chegou à rotina de conclusão. Retorno positivo indica que a rotina devolveu uma quantidade ou sinal maior que zero. Para a domesticação esse campo não se aplica. Uma avaliação sem execução pode decorrer de outra escolha, interrupção ou término da janela.

| Ação | Vales com opção | Vales com execução | Vales com resultado positivo | Execuções | Positivas |
|---|---:|---:|---:|---:|---:|
| Oferecer banquete | 12 | 8 | 8 | 24 | 24 |
| Comer em banquete | 8 | 5 | 5 | 22 | 17 |
| Retribuir banquete | 5 | 3 | 3 | 6 | 6 |
| Pagar compensação | 0 | 0 | 0 | 0 | 0 |
| Redistribuir pelo fundo | 0 | 0 | 0 | 0 | 0 |
| Comparecer ao templo | 10 | 9 | 9 | 103 | 103 |
| Instalar dispositivo | 12 | 0 | 0 | 0 | 0 |
| Recolher produção | 0 | 0 | 0 | 0 | 0 |
| Reparar dispositivo | 0 | 0 | 0 | 0 | 0 |
| Abater animal | 0 | 0 | 0 | 0 | 0 |
| Ocupar casa abandonada | 12 | 1 | 1 | 1 | 1 |
| Domesticar animal | 12 | 4 | — | 7 | — |
| Visitar mercado | 12 | 12 | 12 | 1581 | 1581 |
| Pavimentar | 12 | 12 | 12 | 653 | 569 |
| Migrar | 12 | 3 | 3 | 9 | 8 |
| Tratar doença | 12 | 11 | 11 | 71 | 56 |
| Provocar incêndio | 10 | 0 | 0 | 0 | 0 |
| Combater incêndio | 9 | 2 | 0 | 3 | 0 |
| Retirar do fundo | 0 | 0 | 0 | 0 | 0 |

## Pactos que começaram

Valores acumulados para os 12 vales, contando inícios e não o estoque final.

| Tipo interno | Vales | Inícios |
|---|---:|---:|
| inform | 12 | 567 |
| cofound | 12 | 415 |
| replant | 12 | 258 |
| nosteal | 12 | 194 |
| nofire | 12 | 99 |
| aid | 12 | 91 |
| defense | 12 | 85 |
| exclude | 12 | 64 |
| union | 11 | 53 |
| access | 12 | 53 |
| pledge | 12 | 45 |
| gathering | 12 | 42 |
| share | 11 | 35 |
| recognize | 7 | 13 |
| guardian | 7 | 12 |
| peace | 5 | 8 |
| revenge | 5 | 5 |
| lend | 3 | 3 |
| boycott | 3 | 3 |
| tribute | 2 | 2 |
| territory | 2 | 2 |
| guard | 2 | 2 |
| exchange | 1 | 1 |

Sem início registrado para vassal, custody, fund, commons e third. A criação conjunta de um fundo (cofound) é um desenho distinto de fund.

## Seguimento exploratório com três vales de 100 minutos

Usei as sementes 13 a 15, sem escolhê-las por desempenho. O motor foi atualizado por outras sessões entre as baterias. Cada bateria usou uma cópia fixa das fontes. Não agregue os lotes para estimar uma única taxa nem atribua diferenças exclusivamente à duração.

| Vale | População final | Ritos (3+) | Banquetes | Instalações | Recolhas positivas | Guerras |
|---|---:|---:|---:|---:|---:|---:|
| 13 | 34 | 13 (2) | 0 | 2 | 10 | 0 |
| 14 | 59 | 17 (6) | 6 | 0 | 0 | 0 |
| 15 | 59 | 3 (0) | 3 | 0 | 0 | 1 |

- Os 33 ritos encerrados ocorreram depois do minuto 60. Oito com pelo menos três pessoas, com máximo de nove no vale 14.
- O vale 13 registrou a primeira instalação no minuto 19 e a primeira recolha no 22. Duas instalações e dez recolhas positivas demonstram que o ciclo pode funcionar sem prioridade. Não apareceu opção de reparo.
- No vale 15, a guerra começou no minuto 88 e houve um pacto de trégua. Também houve duas mudanças de casa. Não ocorreram captura, fluxo forçado, compensação ou retribuição nos três vales.
- Houve 198 fechamentos de minuto com fundo construído, nenhum com estoque positivo de qualquer bem. Para investigar a redistribuição, vale medir primeiro as propostas de depósito e as entregas, inclusive as que começam e terminam dentro do mesmo minuto. A ausência de dívidas de sangue também se repetiu.

## Método e reprodução

A bateria principal teve 720 minutos de simulação e 43.912 pessoas-minuto. O seguimento teve 300 minutos e 17.705 pessoas-minuto. Cada pessoa viva no início do minuto contribui com uma unidade. Em ambos os lotes, 48 habitantes iniciais, configurações padrão do motor e somente a semente variando. Sem ordens, mortes provocadas, transferência de estoques, grupos definidos pelo ensaio ou ajuste de incentivos. Contadores externos acompanham o motor em memória. Nenhum ajuste de frequência foi aplicado ao jogo.

O erro contábil absoluto máximo foi 2,1050e-13 no lote principal e 2,0695e-13 no seguimento. O script interrompe a execução se o erro alcançar 10⁻⁸ ou se os fluxos acompanhados não forem finitos.

Em um controle separado, duas instâncias da mesma versão foram acompanhadas durante 30 minutos com a semente observacao-01, uma com sondas e outra sem. Coincidiram em todos os minutos as posições, pessoas vivas, energia, saúde, grupos, tarefas, estoques individuais, totais, fluxos, diário, pactos, guerras e ritos comparados pelo script. Esse controle verifica a instrumentação na versão em que rodou. Não reproduz retroativamente os dois lotes.

O script lê a ordem do build. Os parâmetros são quantidade de vales, minutos, número de execuções simultâneas, arquivo de saída e número da primeira semente. Escolha um novo nome de saída a cada repetição. As sondas dependem de trechos específicos do motor e verificam se cada trecho é único. Se a fonte mudar, revise esses pontos.

```powershell
node ensaio-frequencias.cjs 12 60 3 repeticao-60.jsonl 1
node ensaio-frequencias.cjs 3 100 3 repeticao-100.jsonl 13
node ensaio-frequencias.cjs --controle 30 observacao-01
```

Cada linha JSON corresponde a uma semente. Chaves de contagem ausentes equivalem a zero. Em counts, nomes terminados em Min são amostras no fim de minuto e Window conta minutos com uma ou mais avaliações. options conta avaliações individuais, done conclusões, positive retornos positivos, first primeira observação, signed pactos iniciados, rites pares de minuto e presença final e flow volume acumulado.

| Série | Dados | SHA-256 das fontes normalizadas |
|---|---|---|
| Principal | [12 vales](frequencias.jsonl) | `be03f5c448c73c0cb530ad26fb315656bcde1edde692c41175b8cba5f22f2e2a` |
| Seguimento | [3 vales](frequencias-longas.jsonl) | `6e885d557063ae9a5ff0b83ae18eedb4cacdbdcb002ee282317ac11167b7fe66` |
| Controle pareado | 30 comparações | `e7692998d23d645e83e5461f4decdd8cc2cd98b2ca22a1e84bc8e83de9e268bf` |

Os identificadores permitem detectar mudanças de versão. Os arquivos de dados preservam os resultados medidos, sem cópias históricas do motor.
