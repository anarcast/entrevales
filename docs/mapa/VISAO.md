<!-- GERADO por ferramentas/mapa/gerar.cjs --visao; não editar à mão. Conflito: gere de novo. -->
# Visão geral do mapa

Figura fixa. A versão completa, com zoom, dados e edição, está explicada em [LEIA.md](LEIA.md). Linha tracejada: ligação futura.

## Caminhos e como um vira o outro

```mermaid
flowchart LR
  c0["Anarquismo"]
  c1["Bandos saqueadores"]
  c2["Capitalismo"]
  c3["Cidade mercantil"]
  c4["Civilização antiga"]
  c5["Comunismo"]
  c6["Governo dos bens comuns"]
  c7["Escravismo"]
  c8["Feudalismo"]
  c9["Império tributário"]
  c10["Mutualismo"]
  c11["Economia planejada"]
  c12["Regimes de reciprocidade"]
  c13["Civilização redistributiva"]
  c14["Teocracia"]
  c0 -.->|"pode virar"| c6
  c1 -.->|"pode virar"| c9
  c1 -.->|"pode virar"| c8
  c2 -->|"pode virar"| c5
  c3 -.->|"pode virar"| c2
  c4 -->|"pode virar"| c9
  c4 -->|"reforça"| c11
  c5 -->|"pode virar"| c11
  c6 -->|"reforça"| c0
  c6 -->|"reforça"| c5
  c7 -.->|"pode virar"| c0
  c7 -.->|"pode virar"| c8
  c8 -.->|"pode virar"| c2
  c9 -.->|"pode virar"| c8
  c9 -->|"reforça"| c7
  c10 -->|"trava"| c2
  c10 -.->|"pode virar"| c5
  c11 -.->|"pode virar"| c2
  c12 -->|"trava"| c2
  c12 -->|"pode virar"| c13
  c12 -.->|"pode virar"| c3
  c13 -.->|"pode virar"| c4
  c13 -.->|"pode virar"| c14
  c13 -.->|"pode virar"| c8
  c14 -->|"pode virar"| c13
```

## Anarquismo

Ninguém manda de forma permanente; grupos livres se combinam por acordo e podem sair.

**Quando:** Sair do grupo, recusar ordem e juntar aliados contra quem quer mandar custa menos do que obedecer.

```mermaid
flowchart LR
  e0["Sair é barato"]
  e1["Freio a quem quer mandar"]
  e2["Resolver sem juiz fixo"]
  e3["Federação de grupos"]
  e4["Defesa sem exército fixo"]
  e0 -->|"quem pode ir embora não precisa aceitar"| e1
  e1 -->|"sem chefe, a disputa precisa de outro caminho"| e2
  e2 -.->|"confiança entre grupos nasce de disputas bem resolvidas"| e3
  e3 -.->|"mais gente avisa e acode"| e4
  e4 -->|"sair não significa ficar sem defesa"| e0
```

## Bandos saqueadores

Um grupo vive de tomar o que os outros produzem.

**Quando:** Saquear rende mais por esforço do que plantar, e a reação dos vizinhos é fraca.

```mermaid
flowchart LR
  e0["Saque que compensa"]
  e1["Bando com chefe de guerra"]
  e2["Reação dos vizinhos"]
  e3["Bandido que se fixa"]
  e0 -->|"butim atrai gente"| e1
  e1 -->|"mais força, menos risco"| e0
  e0 -->|"quem perde se organiza"| e2
  e2 -->|"trava: sobe o custo de atacar"| e0
  e1 -.->|"alvo esgotado vale mais protegido"| e3
```

## Capitalismo

Quem tem os meios de produção paga quem não tem, vende o que foi feito e reinveste o ganho.

**Quando:** O trabalho pago passa a responder pela maior parte do que circula, e o ganho volta como mais ferramenta, moinho ou oficina.

```mermaid
flowchart LR
  e0["Gente sem meios próprios"]
  e1["Trabalho por salário"]
  e2["Mercado de tudo"]
  e3["Crédito para produzir"]
  e4["Reinvestir o ganho"]
  e5["Garantia da propriedade"]
  e0 -->|"a saída de quem trabalha fica pior e o salário vira melhor opção"| e1
  e1 -->|"quem recebe pagamento precisa comprar o que come"| e2
  e2 -->|"quem vende muito tem reputação para tomar emprestado"| e3
  e3 -.->|"empréstimo que vira meio de produção"| e4
  e4 -.->|"quem produz mais barato ocupa a terra e tira a saída dos outros"| e0
  e5 -->|"bem reconhecido corre menos risco e vale investir"| e4
  e4 -->|"quem tem mais a perder paga pela guarda"| e5
```

## Cidade mercantil

Um porto ou praça vive de ligar lugares que produzem coisas diferentes.

**Quando:** A diferença de preço entre lugares distantes paga a viagem com folga.

```mermaid
flowchart LR
  e0["Rotas e transporte"]
  e1["Posto de troca"]
  e2["Quem compra para revender"]
  e3["Conselho de mercadores"]
  e0 -.->|"viagem barata abre diferença de preço"| e2
  e1 -->|"lugar seguro para encontrar comprador"| e2
  e2 -->|"riqueza vira voz"| e3
  e3 -->|"taxa paga a guarda e a paz"| e1
  e2 -.->|"quem lucra financia cais e caminho"| e0
```

## Civilização antiga

Cidade, templo, escrita e celeiro central apoiados numa roça que rende sobra.

**Quando:** A sobra de grãos num lugar é grande e constante o bastante para sustentar quem não planta.

```mermaid
flowchart LR
  e0["Sobra de grãos"]
  e1["Obras de água"]
  e2["Templo que guarda e distribui"]
  e3["Escrita e contas"]
  e4["Cidade com ofícios"]
  e0 -->|"a sobra sustenta quem não planta"| e4
  e1 -.->|"água na seca mantém a safra"| e0
  e2 -->|"guardar o que é de muitos exige anotar"| e3
  e3 -.->|"reserva contada dura até a próxima safra"| e0
  e0 -->|"a oferta vira obra"| e2
  e4 -->|"muita gente junta suja a água e pede obra"| e1
```

## Comunismo

Os meios de produção são de todos, e cada um retira conforme precisa.

**Quando:** O fundo comum passa a receber a maior parte do que se produz, também ferramenta e obra, e quem retira não precisa provar que pôs.

```mermaid
flowchart LR
  e0["Fundo que recebe quase tudo"]
  e1["Ferramenta e obra de todos"]
  e2["Retirar conforme a necessidade"]
  e3["Decidir em assembleia"]
  e4["Lidar com quem não contribui"]
  e0 -.->|"a sobra do fundo paga a obra do grupo"| e1
  e1 -->|"quem não depende de dono retira sem dever favor"| e2
  e3 -->|"quem decide confia e deposita"| e0
  e2 -->|"retirada livre abre espaço para o encosto"| e4
  e4 -->|"o fundo não esvazia"| e0
```

## Governo dos bens comuns

Quem usa a água, o peixe ou a mata cria e fiscaliza as próprias regras.

**Quando:** O recurso compartilhado escasseia, o dano é percebido a tempo e quem usa consegue votar e fazer valer um limite.

```mermaid
flowchart LR
  e0["Perceber o dano"]
  e1["Votar um limite"]
  e2["Fiscalizar uns aos outros"]
  e3["Mudar a regra com o tempo"]
  e0 -->|"quem sofre propõe"| e1
  e1 -->|"regra sem olho não vale"| e2
  e2 -->|"cumprimento visto aumenta a adesão"| e1
  e2 -.->|"a falha observada mostra o que mudar"| e3
  e3 -.->|"nova medida do recurso"| e0
```

## Escravismo

A produção depende de gente capturada ou presa por dívida, que não pode sair.

**Quando:** Capturar e vigiar alguém rende mais do que pagar, porque há terra livre demais para alguém aceitar salário.

```mermaid
flowchart LR
  e0["Captura na guerra"]
  e1["Prisão por dívida"]
  e2["Vigiar e punir"]
  e3["Roça grande com muitos braços"]
  e4["Fuga e revolta"]
  e0 -->|"cativos trabalham na terra do captor"| e3
  e1 -->|"devedor entra como braço"| e3
  e3 -->|"muita gente sem vontade de ficar"| e2
  e2 -->|"trava: o olhar de perto baixa a chance de escapar"| e4
  e3 -.->|"cada cativo a mais rende e pede outra guerra"| e0
  e4 -.->|"trava: rebelião conjunta destrói o ganho"| e3
```

## Feudalismo

Quem controla a terra e a defesa recebe renda e serviço de quem vive nela.

**Quando:** A terra boa fica nas mãos de poucos que também protegem, e a proteção é paga em produto ou trabalho.

```mermaid
flowchart LR
  e0["Terra com senhor"]
  e1["Renda em produto ou trabalho"]
  e2["Proteção em troca de lealdade"]
  e3["Guerreiros montados"]
  e4["Posição que passa aos filhos"]
  e0 -->|"ceder um pedaço em troca de parte da safra"| e1
  e2 -->|"quem protege cobra sem precisar de força"| e1
  e1 -.->|"a sobra sustenta gente que só luta"| e3
  e3 -.->|"defesa melhor atrai mais dependentes"| e2
  e4 -->|"a terra não se reparte a cada geração"| e0
```

## Império tributário

Um centro armado domina outros grupos e vive do tributo deles, sem mexer em como produzem.

**Quando:** Vencer e cobrar todo ano rende mais do que saquear uma vez.

```mermaid
flowchart LR
  e0["Conquista"]
  e1["Tributo regular"]
  e2["Administrar de longe"]
  e3["Revolta das bordas"]
  e0 -->|"rendição com pagamento no lugar do saque"| e1
  e1 -->|"cobrar todo ano exige conta e caminho"| e2
  e1 -.->|"tributo sustenta o exército"| e0
  e2 -->|"trava: resposta rápida e serviço prestado"| e3
  e1 -->|"cobrança acima do que o grupo suporta"| e3
```

## Mutualismo

Produtores donos do próprio trabalho trocam em pé de igualdade, com crédito mútuo.

**Quando:** O crédito entre iguais sai mais barato do que trabalhar para alguém.

```mermaid
flowchart LR
  e0["Oficina de quem trabalha"]
  e1["Crédito mútuo"]
  e2["Associação para obra grande"]
  e3["Preço pelo trabalho"]
  e0 -->|"quem produz sabe quanto custou"| e3
  e3 -->|"troca repetida vira conta corrente"| e1
  e1 -.->|"adiantar material para obra comum"| e2
  e2 -->|"máquina cara sem patrão"| e0
```

## Economia planejada

Um centro decide o que se produz e distribui por conta e ração.

**Quando:** O plano do conselho passa a orientar a maior parte do trabalho, e a ficha vale mais do que a troca.

```mermaid
flowchart LR
  e0["Saber o que há e o que falta"]
  e1["Definir metas de trabalho"]
  e2["Distribuir por conta"]
  e3["O planejador e seu interesse"]
  e0 -->|"meta nasce da conta"| e1
  e1 -->|"quem cumpre recebe"| e2
  e2 -.->|"cada retirada anotada atualiza a conta"| e0
  e1 -->|"decidir por todos dá poder"| e3
  e3 -.->|"trava: erro escondido para manter o cargo"| e0
```

## Regimes de reciprocidade

Dar, receber e retribuir organizam a vida entre parentes, vizinhos e grupos.

**Quando:** A dádiva responde pela maior parte do que circula, e o que se ganha ao dar é laço e apoio futuro.

```mermaid
flowchart LR
  e0["Dar antes de pedir"]
  e1["Lembrar o que se deve"]
  e2["Rede de parentes e uniões"]
  e3["Presente entre grupos"]
  e4["Vergonha de acumular"]
  e0 -->|"todo presente deixa uma dívida sem prazo"| e1
  e1 -.->|"quem retribui recebe de novo"| e0
  e2 -->|"laço baixa o risco de dar"| e0
  e0 -.->|"a sobra do grupo vira presente ao vizinho"| e3
```

## Civilização redistributiva

Tudo vai a um centro, que devolve em comida, festa, obra e socorro.

**Quando:** Entregar ao centro e receber dele passa a ser mais seguro do que guardar em casa ou trocar.

```mermaid
flowchart LR
  e0["Entrega ao centro"]
  e1["Armazém comum"]
  e2["Devolver a quem precisa"]
  e3["Festa e obra pública"]
  e4["Autoridade pela generosidade"]
  e0 -->|"o que chega precisa ser guardado"| e1
  e1 -->|"a reserva atravessa a estação ruim"| e2
  e2 -->|"quem recebe reconhece"| e4
  e4 -->|"reconhecido o centro, entregar vira dever"| e0
  e1 -.->|"sobra que ia estragar vira prestígio"| e3
```

## Teocracia

Quem fala pelo sagrado decide sobre terra, sobra e conduta.

**Quando:** A crença no sagrado comum vira a principal razão para cumprir regra e entregar sobra.

```mermaid
flowchart LR
  e0["Crença partilhada"]
  e1["Quem conduz o rito"]
  e2["Oferta e templo"]
  e3["Heresia e cisma"]
  e0 -.->|"quem conduz bem o rito ganha confiança"| e1
  e1 -.->|"orienta para onde vai a sobra"| e2
  e2 -->|"obra visível confirma a crença"| e0
  e1 -.->|"quem decide pelo sagrado também erra"| e3
```
