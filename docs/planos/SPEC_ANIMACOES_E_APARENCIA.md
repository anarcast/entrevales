# Animações, efeitos e aparência das pessoas (Claude 4, 24/12/2026)

Pedido do usuário: muita coisa acontece na simulação e não aparece na tela. Quer ver brigas, guerras (diferentes de uma briga comum),
exércitos marchando, líderes e guardas reconhecíveis, pedras quebrando, obras crescendo, e saber se arco e dardos são mesmo usados de longe.

Só plano. Nada mudou no jogo.

## 1. Como está hoje

### 1.1 O que já se mexe
Andar, correr, dormir, sentar; pescar com vara; machado, picareta, enxada e lança balançando na mão; árvore caindo; fogo; canoa;
roupa e armadura; bandeira ao vento; roda do moinho; chuva, neve e noite; estrelinhas ao trombar; canto junto à bandeira; ícones que sobem.

### 1.2 Por que quase não se vê briga
- **O golpe dura um décimo de segundo.** Na velocidade 1×, um quadro da simulação leva 50 ms e o golpe dura no máximo 2 quadros
  (`AtaqueRapido.prepare`). Em 8×, pouco mais de um centésimo. O desenho segue esse tempo e some antes de ser notado.
- **O alvo não reage.** Nada indica que levou o golpe, desviou ou caiu. Quem morre some e vira cruz.
- **O desenho não sabe o que houve.** `s.emit` guarda tipo, autor e lugar, mas não o alvo, a arma, se acertou nem se era guerra.
- **Quem não tem lança bate sem gesto nenhum**: `drawHeld` só desenha ferramentas.

### 1.3 Arco e dardos: a desconfiança estava certa
Existem como objetos e como ofício, mas **ninguém atira**.

- **Mesma distância para todos.** Quem caça acerta a até 60 px do bicho; quem agride, a 80; quem saqueia uma pessoa, a 85. Vale igual com
  arco, lança ou mão vazia. Uma pessoa tem uns 16 px de largura: todos já batem "de longe".
- **Na caça**, arco e dardos só aumentam a força (`huntTier`). Não aumentam o alcance.
- **Contra pessoas não fazem nada.** Força, dano e defesa consultam só a lança (`conduct.js`, `combate.js`, `economy.js`). A exceção é a flecha
  com resina contra muro (`flechasfogo.js`), que também é só uma conta.
- **Nunca são desenhados.** `TASKTOOL` manda mostrar lança em toda caça, briga e guarda.

Medido em dois mundos naturais (`a1` e `b2`, 30 min cada) e numa cena de guerra montada (12 min, todos com arco e lança):

| golpes | mão vazia | arco | dardos | distância do meio, mão vazia | distância do meio, arco |
|---|---|---|---|---|---|
| caça, mundos naturais (394) | 310 | 81 | 3 | 54 px | 54 px |
| briga e agressão, mundos naturais (82) | 63 | 15 | 4 | 70 px | 56 px |
| saque a pessoa, mundos naturais (28) | 24 | 4 | 0 | 67 px | 79 px (só 4 casos) |
| caça, cena de guerra (102) | 1 | 96 | 0 | 55 px (1 caso) | 53 px |

A coluna diz a arma que a pessoa tinha consigo. Nos mundos naturais, quem estava de mão vazia ou com arco (497 dos 504 golpes) não tinha lança: esses golpes saíram sem gesto na tela. Quem tem arco não ataca de mais longe.
Na cena de guerra, os outros 5 golpes de caça foram com lança.

### 1.4 O que acontece sem ter desenho próprio

- **Coração no lugar do ícone.** Todo tipo sem ícone próprio cai no mesmo coração cor-de-rosa (último caso de `pixelMark`). Hoje é assim com pacto, dádiva,
  invenção, ferimento, ataque de fera, banquete, regra nova e cozinha. São 621 de 6.552 avisos (9%) nos dois mundos.
- **Poucos gestos.** Das 55 ações vistas em andamento, 12 têm ferramenta prevista na mão, e só aparece se a pessoa tiver a ferramenta. As outras 43 são o boneco
  parado com um ícone em cima, salvo dormir, sentar e pescar.

- O cavalo montado (`a.mount`) não aparece embaixo de quem monta.
- Obra em andamento é sempre o mesmo monte de tábuas, do primeiro ao último turno (`Props.work`). O fundo e o monumento já crescem.
- A pedra encolhe em quatro tamanhos, sem rachar nem soltar lascas.
- Líder, governante, guarda, comandante, escriba e oficiante são iguais a qualquer um.

## 2. Regras da camada visual

1. **Só olhar.** O desenho lê a simulação e nunca muda nada nela: não usa `s.rng`, não escreve em pessoas nem em coisas. Mesma semente, mesma partida,
   com efeitos ligados ou desligados.
2. **Relógio próprio.** A animação dura tempo de tela (de 0,3 a 1,2 s), não tempo de simulação. Em 4× e 8×, golpes repetidos do mesmo par viram uma luta contínua.
3. **Mostrar só o que houve.** Flecha na tela quer dizer que alguém atirou. Se errou, ela erra.
4. **Clareza antes de enfeite.** De perto, o gesto; de longe, só o que importa (batalha, exército, incêndio).
5. **Nada de sistema pronto.** Ninguém ganha coroa por ser "rei". O sinal nasce do papel que a pessoa tem agora e das cores do próprio grupo; some
   quando ela perde o papel.
6. **Leve.** Teto de 200 partículas, nada fora da tela, até 2 ms por quadro numa vila de 80 pessoas.
7. **Confortável.** Botão de efeitos: desligado, poucos, normal, muitos. Respeita a opção do sistema de reduzir movimento. Sem clarão piscante. Sem sangue
   exagerado. Cor nunca é o único sinal.

## 3. A base

### 3.1 O aviso do motor
Canal novo e barato, ao lado de `s.effects`: `s.visual(tipo, dados)`, esvaziado a cada quadro e ignorado sem tela.

```text
golpe    {de, em, arma, acertou, dano, motivo: briga | defesa | vingança | roubo | guerra | caça | execução}
tiro     {de, em, arma, x0, y0, x1, y1, acertou, guerra}
trabalho {quem, coisa, acao, parte}      parte = quanto falta, de 0 a 1
quebra   {coisa, material}
passagem {de, para, bem, quanto, motivo: troca | dádiva | tributo | saque | salário}
ato      {tipo, quem[], lugar}           pacto, voto, casamento, nascimento, enterro, rito, ensino...
```
Quem implementa acrescenta uma linha no ponto em que a coisa acontece. Nada de texto, nada de sorteio.

### 3.2 `efeitos.js` e `poses.js`
- `efeitos.js`: fila, partículas reaproveitadas, relógio de tela, juntar repetidos, prioridade (morte e tiro antes de poeira).
- `poses.js`: o boneco de 24×25 hoje só tem passos. Acrescentar poses com braços por cima do corpo, guardadas em memória como hoje: golpear, levar golpe,
  mirar, soltar, arremessar, martelar, cavar, agachar, carregar, falar, dar a mão, ajoelhar, caído, mancar.
- Uma tabela única **ação → pose, objeto na mão, efeito**. Ação nova sem linha na tabela é acusada pela conferência (AN-13).

### 3.3 Galeria
Uma página com todas as animações lado a lado, cada uma com botão de repetir e as velocidades 1×, 4× e 8×. Serve para o usuário aprovar o visual sem esperar a cena
acontecer, e para as IAs verem o que fizeram.

## 4. Arco e dardos de verdade

Isto **muda a simulação**, por isso é tarefa separada, com chave `cfg.armasDistancia` (0 = como hoje) e medição antes e depois.

| arma | alcance inicial | como é |
|---|---|---|
| mão vazia, lança | encostado (uns 20 px; a lança um pouco mais) | precisa chegar perto |
| dardo | uns 70 px | poucos por vez; pode ser recolhido |
| arco | uns 130 px | mira parado; flecha acaba e se fabrica |

- A flecha leva tempo para chegar; o alvo pode ter andado. A chance cai com distância, noite, alvo correndo, mata e muro; sobe com a prática.
- Quem tem arco escolhe entre atirar, recuar ou lutar de perto. Quem não tem procura abrigo ou avança.
- Vale na caça, na defesa, na guarda, na briga e na guerra.
- Quem é atingido de longe pode não saber quem atirou, se ninguém viu.
- **Risco.** Aproximar o golpe sem arma de longe pode derrubar a caça, porque o bicho foge antes. Fazer em dois passos: primeiro alcance maior para arco e
  dardos; depois, com a caça medida, encostar os outros. Distâncias da tabela são ponto de partida meu.
- Até lá, o desenho mostra a verdade: golpe a 60 px aparece como investida, em que a pessoa salta até o alvo e volta. Não inventar flecha.

## 5. Catálogo

**A** = pedido direto ou mais importante; **B** = ajuda muito; **C** = acabamento.

### 5.1 Briga e guerra (A)

| | briga ocasional | roubo | guerra |
|---|---|---|---|
| gesto | empurrão, soco, o que tiver na mão | puxa o bem; ele salta de uma mão à outra | estocada, tiro, golpe em grupo |
| efeito | poeira baixa e risco claro | bem voando e poeira de fuga | faíscas, poeira alta, flechas |
| em volta | quem vê vira o rosto ou se afasta | testemunhas apontam | estandartes, gritos, linhas dos dois lados |
| cor | neutra | neutra | faixa no braço com a cor de cada grupo |
| de longe | nada | nada | marca de batalha no lugar, no mapa e no minimapa |
| depois | os dois mancam, estrelas em quem perdeu | rastro do ladrão | armas caídas e chão pisado por alguns minutos |

Vingança, defesa e execução usam os gestos da briga, com um sinal curto do motivo. Levar golpe: corpo recua 3 px e clareia uma vez. Defender: escudo ou braço à frente.
Morte: a pessoa cai e fica no chão antes do enterro. Fuga: mãos no alto e gotas de suor. Rendição: joelho no chão.

### 5.2 Exército (A)
- **Reunir** (`muster`): roda em volta do estandarte, lanças para o alto, gente chegando.
- **Marchar** (`march`): fileiras de dois ou três atrás do comandante, passo junto, poeira. A fileira é só desenho: desloca cada um até 12 px, sem mudar a posição real.
- **Comandante** à frente, com o estandarte do grupo. Se morre, outro pega ou o pano cai.
- **Ânimo** (`army.morale`): baixo, fileira aberta e lanças baixas.
- **Dispersar**: volta em desordem; quem saqueou volta carregado.

### 5.3 Quem é quem (A)

| papel (de onde se lê) | sinal |
|---|---|
| líder de grupo (`g.leader`) | faixa na cabeça na cor do grupo |
| governante (`st.ruler`) | manto com a borda do Estado e bastão |
| guarda do Estado (`st.enforcers`) | peitoral com o emblema e porrete ou lança |
| comandante (`army.cmd`) | pluma e estandarte |
| combatente (`a.army`) | faixa no braço |
| conselheiro (`g.gov[…].holders`) | colar |
| oficiante de templo | túnica clara e adorno |
| escriba (`house.keeper`) | tabuleta debaixo do braço |
| vigia de plantão | escudo pequeno às costas |
| quem trabalha à força ou em cativeiro | roupa crua, sem adorno |

- Cor e emblema vêm da bandeira do grupo; sem bandeira, da cor que o grupo já usa no mapa. Dois sinais no máximo por pessoa; vale o papel mais alto.
- O sinal não substitui a roupa que a pessoa fez. Passar o mouse diz o papel em palavras.
- A troca de papel tem um instante próprio: entrega do bastão, aclamação ou queda.
- Fora desta especificação: a insígnia virar objeto de verdade, que custa, se rouba e ajuda a ser reconhecido.

### 5.4 Pedra, madeira e terra (A)
- **Pedra e minério:** racha em três etapas, solta lascas a cada batida e se desfaz em pedaços ao acabar. A cor da lasca segue o material.
- **Árvore:** lascas e copa tremendo a cada machadada, antes da queda que já existe.
- **Terra:** cavar, plantar, regar, adubar e colher com gesto próprio; grão caindo no cesto; torrões ao cavar vala e poço.

### 5.5 Obras (A)
- Quatro etapas que seguem o avanço real: marcação no chão, base, estrutura com andaime, cobertura. Cada tipo de obra com a sua silhueta.
- A cada turno: poeira pequena, martelo no compasso e a peça nova encaixando. Quem traz material solta a carga e a pilha diminui.
- Obra parada junta mato. Pronta: poeira se abre e os presentes comemoram. Conserto e desabamento também aparecem.
- Vale para cerca, muro, abrigo, fundo, ponte, torre, templo, moinho, praça, forja, casa de tabuletas, poço, vala, caminho e monumento.

### 5.6 Ofícios (B)
Forja com faíscas e fole; fornalha com fumaça conforme o fogo; farinha e pó no moinho quando mói (a roda já gira com a água, PR 663); mão de pilão; fiar e tecer; curtir; moldar barro; cozinhar com vapor;
escrever em tabuleta; tratar doente; apicultor com fumaça.

### 5.7 Convívio (B)

| acontece | aparece |
|---|---|
| conversa | balões com o assunto em desenho; confusos quando não se entendem |
| troca | os dois bens se cruzam no ar |
| dádiva | um bem vai, com brilho breve |
| tributo e taxa | bens vão ao cobrador, com o emblema dele |
| crédito | uma marca passa no lugar do bem |
| pacto firmado, quebrado | mãos dadas e nó; nó que se parte |
| votação | mãos erguidas e o resultado |
| ensino | desenho do saber passa de um a outro |
| ajuda recusada, boicote | palma à frente; costas viradas |
| namoro, união, nascimento, luto | corações, guirlanda, embrulho, cabeça baixa |
| rito, banquete, enterro | roda, mesa no chão, cortejo |

### 5.8 Corpo (B)
Doente (tom esverdeado e tosse), ferido (atadura e manca), com frio (treme) ou calor, faminto (ombros caídos), grávida (barriga), velho (cabelo branco e curvado),
com deficiência (muleta), exausto, em pânico, montado no cavalo, preso. No máximo um sinal de corpo por vez: o mais grave.

### 5.9 Bichos e mundo (B e C)
Bicho atacando, ferido, fugindo, comendo e caindo; urso erguido; cão ao lado do dono; abelhas. Brasas e fumaça levadas pelo vento, ponte cedendo, água correndo na vala,
folhas por estação, pegadas na neve, peixe saltando. Entrada na caverna é a Issue 554.

### 5.10 De longe
Com a câmera afastada, os gestos somem e ficam só marcas: batalha, exército em marcha, incêndio, obra grande, banquete, peste. As mesmas no minimapa. Clicar leva até lá.

### 5.11 Som (C)
Poucos, curtos e ligados ao botão que já existe: pedra, machado, martelo, flecha, choque de armas, tambor de marcha. Só do que está na tela.

## 6. Tarefas

| tarefa | o que é | para | depende de |
|---|---|---|---|
| AN-1 (#664) | Base: aviso visual do motor, camada de efeitos, poses e galeria | Claude 2 | pode começar já |
| AN-2 (#665) | Arco e dardos passam a atirar de longe (muda a simulação) | Codex | pode começar já |
| AN-3 (#666) | Briga, roubo e guerra com gestos e efeitos diferentes | Claude 2 | AN-1 |
| AN-4 (#667) | Exército reunindo, marchando em fileiras e voltando | Claude 3 | AN-1 |
| AN-5 (#668) | Líder, governante, guarda, escriba e outros papéis na aparência | Claude 1 | AN-1 |
| AN-6 (#669) | Pedra que racha, árvore que treme e terra que se abre | Claude 2 | AN-1 |
| AN-7 (#670) | Obras em quatro etapas, com poeira, martelo e andaime | Claude 1 | AN-1 |
| AN-8 (#671) | Ofícios em movimento: forja, forno, moinho, tear, cozinha e escrita | Codex | AN-1 |
| AN-9 (#672) | Convívio visível: troca, dádiva, tributo, pacto, voto, ensino e rito | Claude 3 | AN-1 |
| AN-10 (#673) | Corpo e montaria: doença, ferida, idade, frio, gravidez, cavalo | Claude 1 | AN-1 |
| AN-11 (#674) | Bichos, fogo, água e estações | Claude 2 | AN-1 |
| AN-12 (#675) | Marcas de longe, minimapa e som | Codex | AN-3, AN-4 |
| AN-13 (#676) | Conferência: ação sem desenho, partida idêntica e peso na tela | Claude 4 | AN-3, AN-5, AN-6, AN-7 |

A AN-1 vem primeiro: as outras usam a base dela. A AN-2 mexe na simulação e pode andar em paralelo.

## 7. Como saber se funcionou

- **Mesma partida:** com efeitos ligados e desligados, estado idêntico ao fim de 20 min na mesma semente.
- **Nada escondido:** toda ação possível tem linha na tabela de aparência, ou está na lista das que ficam sem, com o motivo.
- **Verdade:** número de flechas na tela igual ao de tiros da simulação.
- **Leveza:** até 2 ms por quadro com 80 pessoas; sem queda em 8×.
- **Leitura:** o usuário olha a galeria e a cena de guerra e diz se distingue briga, roubo e guerra, e se acha o líder sem clicar. Quem aprova o visual é ele.

## 8. Limites
- As contagens vêm de 2 mundos naturais de 30 minutos e de uma cena de guerra de 12. Eram 4 mundos; interrompi 2 para liberar a máquina. As conclusões
  sobre alcance e dano vêm do código, não da amostra.
- Na cena de guerra houve só 1 briga e 4 saques a pessoas: ela não serve para medir combate, só para montar o visual.
- Tempos, distâncias e cores são propostas para ver na galeria, não medidas.
