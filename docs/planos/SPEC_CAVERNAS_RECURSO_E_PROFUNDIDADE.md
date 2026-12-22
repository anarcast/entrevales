# Especificação: cavernas como recurso, profundidade, mineração e armadilha de urso (22/12/2026)

**Pedido do usuário.** A caverna é um recurso como os outros: usa-se, reivindica-se, negocia-se. A diferença é que nela se passa a noite e se guardam poucas coisas, que outra pessoa pode ir lá e pegar.
Devem ser menos e mais espalhadas. Entram também: entrar e sumir do mapa, profundidade, mineração com risco, recursos que só existem ali, tampar e destruir, e armadilha de urso.

**Substitui** a §24.1 de `SPEC_REGIMES_URBANO_GRUPOS_GEMINI.md`. **Completa** a #370 e a #371.

## 1. Por que ainda não aconteceu

| Pergunta | Resposta conferida em 22/12 |
|---|---|
| Havia tarefa? | Sim, a #370, aberta em 21/12 e marcada "em andamento" com o Codex |
| Andou? | Não. O ramo local `codex/cavernas-posse-estoque` está sem commit nem edição e 224 commits atrás do `main` |
| Por que as tarefas fechadas não resolveram? | A especificação antiga **mandava** gravar `owner = a.id` ao ocupar. #83, #85, #87 e #88 cumpriram isso |
| E os ursos? | Prontos: hibernar em caverna **vazia**, saquear comida no outono, portão, fúria. Falta invadir caverna **ocupada** (#371, aberta) |

**Como está o jogo hoje:**

| Medida | Valor |
|---|---|
| Cavernas no mapa padrão | **81 para 48 pessoas** (`world.js`: a conta cresce com a população) |
| Do pouso inicial à caverna mais perto | ~148 px (mediana, 4 sementes) |
| Cavernas ocupadas em 30 min | de 1 a 13, em 55 partidas de 30 min; o resto fica vazio |
| Quanto cabe | 8 no início, até 330 com melhorias |
| Reivindicação | `Social.claimsOf` dá ao dono peso 3 **automático**; árvore, lote e jazida só valem pelo uso |
| Distância | `use()` em `economy.js` gasta o que está na caverna mesmo com a pessoa longe |

## 2. Princípios

1. **Usar não é ter.** Entrar, dormir ou guardar não cria direito. Direito é o que os outros reconhecem, como em qualquer objeto.
2. **Ninguém nasce sabendo** o que há no fundo, que há risco, nem que armadilha rende mais ali.
3. **Nada de regime pronto.** Caverna livre, comum, de um grupo, alugada ou disputada: tudo tem de sair do uso, dos pactos e das normas.
4. **Toda proibição tem a obrigação espelho** (seção 3.4).
5. **Nada some da conta.** Todo bem passa por `acc.produced`, `input` ou `lost`; erro até 1e-8.

## 3. A caverna como recurso

### 3.1 Quantas e onde (`world.js`)
- A quantidade depende do **tamanho do mapa**, nunca da população. No mapa padrão: cerca de **9 rasas e 2 profundas** (mínimo 1 profunda, máximo 4).
- Distância mínima entre elas: 380 px. Mais chance em serra e encosta; nenhuma vantagem para quem começa perto.
- Campos novos: `cavernas` (multiplicador, padrão 1) e `cavernasFundas` (padrão automático).

### 3.2 Dois tipos

| | Rasa | Profunda |
|---|---|---|
| Quantas pessoas dormem | 1 | até 3 |
| Quanto guarda | 6 | 14 |
| Níveis | entrada | entrada, galeria e fundo |
| Minério e recursos novos | não | sim |
| Atração para o urso | normal | maior (seção 7) |

Criança de colo vai com quem cuida dela e não conta como vaga. Caverna não se "melhora" até 330: quem precisa guardar muito usa casa, silo, celeiro ou fundo.

### 3.3 Usar, guardar, pegar
- **`a.cave` continua sendo a base da pessoa** (onde ela deixa as coisas e costuma dormir). São 961 usos no código; não renomear. O que muda é que **base não é direito**.
- `cave.owner` deixa de valer para cavernas. `claimsOf` e `owner` passam a ler `cave.claims`, como nos demais objetos. O uso repetido, a melhoria e a defesa aumentam a reivindicação; o abandono a faz cair.
- **Várias pessoas podem usar a mesma caverna**, mesmo sem laço. Cheia, quem chega procura outro lugar, negocia ou disputa a vaga.
- O que se guarda ali fica numa **pilha só**. O motor lembra quem trouxe o quê apenas para as pessoas julgarem depois.
- **Pegar** é ação simples para quem está lá dentro. Se há reivindicação reconhecida e alguém viu ou deu falta, vira furto na opinião dos outros. Se não há, é uso normal.
- Só se gasta o que está na caverna **estando nela**. Longe, conta só o que se leva.
- O pouso no chão segue a mesma regra: é onde as coisas estão, não uma propriedade automática.

### 3.4 Acordos e normas
Tudo pela gramática que já existe (reivindicar, pacto, norma, terra em volta). Exemplos que têm de ser **possíveis**, não prontos:

| Proibição ou direito | Obrigação espelho |
|---|---|
| Não entrar na caverna dos outros | Dar pouso a quem não tem teto em noite de perigo |
| Não pegar o que outro guardou | Repor ou dividir o que se pegou |
| Uso só do grupo | Vigiar e manter a entrada em turnos |
| Alugar a vaga | Garantir a vaga a quem pagou |
| Não tampar a caverna | Desobstruir a que foi tampada |
| Não minerar ali | Escorar a galeria que se usa |

Quem hoje lê `cave.owner` precisa passar a ler reivindicação ou pacto: `posse.js`, `casamento.js`, `urbano.js` (aluguel), `social.js` (`sleepSite`, herança), `life.js`, `polity.js`, `lands.js`, `migrante.js`, `oficios.js`, `genome.js`, `sondagem.js`, `urso.js`, `ursofome.js`, `conduct.js`, `estado.js`, `exercito.js`, `laboratorio.js`, `app.js`. Todos precisam aceitar caverna **sem dono** sem erro. `queimadura.js` conta o estoque da caverna mesmo de longe: corrigir junto.

## 4. Entrar e sair

- Estado novo `a.dentro = {caverna, nivel}`. Quem está dentro:
  - **some do mapa**, com animação curta: anda até a boca, encolhe e escurece; ao sair, o contrário;
  - não é visto nem alcançado de fora; encontra, conversa ou briga só com quem está no mesmo nível;
  - fica protegido do frio e das feras comuns.
- Na boca aparece um sinal com **quantos estão dentro**. Clicar na caverna mostra quem são, o que há guardado e o que já se descobriu dela.
- A animação é só da tela: ligada ou desligada, a partida é idêntica.

## 5. Explorar e minerar

- **Quem vai:** mais chance para quem tem `strategy.explore` e `curiosity` altos. O valor de explorar usa só o que a pessoa **sabe**; o desconhecido vale pela novidade, igual para toda caverna ainda não vista.
- **Descer:** entrada → galeria → fundo. Abaixo da entrada precisa de luz (tocha ou lamparina, que se gasta).
- **Minerar:** picareta melhora muito; sem ela só se tira o que está solto. Cada veio tem estoque finito.
- **Saber:** a pessoa guarda o que viu (nível, bens, perigos, data). Conta aos outros nos encontros, como em `spots.js`, conforme confiança e língua; pode gravar em mapa. Ninguém lê o conteúdo real sem ter entrado.

### Recursos que só existem em caverna
A pessoa encontra "uma pedra amarela que cheira mal", não "enxofre, para fazer X". O uso sai das **propriedades do material**, no sistema de invenção que já existe.

| Bem | Onde | O que pode render, se alguém descobrir | Cuidado |
|---|---|---|---|
| Guano | galeria com morcegos | adubo forte | poeira faz mal ao pulmão |
| Salitre | paredes da galeria | conserva carne sem sal; atiça o fogo | em excesso, envenena |
| Enxofre | fundo | espanta praga e mofo; remédio de pele; fumaça sufocante | respirar queimando faz mal |
| Cristal | fundo, raro | ponta muito dura; adorno; candidato a objeto sagrado | mineração lenta |
| Calcita | galeria | argamassa: obra de pedra mais durável | pesada |
| Cogumelo de caverna | galeria úmida | comida rara ou remédio | uma parte é venenosa |

Também há **cobre, ferro e carvão** no fundo, em veios menores que os da serra. Os seis bens entram no catálogo com propriedades e com desenho.

## 6. Riscos

Os números são ponto de partida, a calibrar.

| Risco | Como funciona | O que ajuda |
|---|---|---|
| **Falta de ar** | Cada nível tem ar. Gente gasta 1/min, tocha 1,5, fogueira 6. Repõe 4/min na galeria, 1,5 no fundo, **zero se tampada**. Ar baixo cansa; muito baixo fere e mata (`asfixia`) | sair a tempo, menos gente, não acender fogo |
| **Desabamento** | A chance cresce com o que já se cavou e com a profundidade. Fere, prende ou mata | **escorar** com madeira |
| **Ficar preso** | Quem está atrás do bloqueio tem só o ar que resta | outros cavam para salvar; quem está dentro também cava |
| **Morcegos** | Moram em cavernas profundas. Luz e barulho os agitam; mordem | fumaça os espanta por um tempo |
| **Doenças** | Nova: **raiva** (rara, quase sempre mata). Nova: **mal do pulmão** (poeira de guano). Ferida pode infeccionar | não mexer no guano sem proteção; cuidado de doentes |

- Quem sai ou vê o acidente **aprende** o perigo e conta. Antes disso ninguém o calcula.
- Salvar alguém é decisão de quem está fora: laço, parentesco, norma ou pacto pesam; o risco também.

## 7. Urso

- Atração = comida guardada × facilidade de entrar × (1,5 se profunda). Gente dentro **deixa de ser garantia**: o urso com fome pode invadir caverna ocupada, sobretudo com poucos dentro (#371).
- Na luta em caverna, o urso ataca com vantagem; portão, armadilha e número de defensores contam.
- Fogueira comum não espanta urso.
- Para hibernar, prefere caverna profunda e vazia; na falta, tenta expulsar quem está fraco.

## 8. Tampar, destruir, reabrir

| Ação | Custo | Efeito | Volta atrás? |
|---|---|---|---|
| **Tampar** | pedra e trabalho | ninguém entra nem sai; o ar para de renovar | sim, **desobstruindo** |
| **Derrubar a boca** | picareta e muito trabalho, com risco para quem faz | a caverna fecha | só com trabalho pesado de várias pessoas |

- **Ficam lá** os bens, os mortos e quem estiver dentro. Nada é apagado da contabilidade.
- Motivos possíveis: prender o urso que hiberna, negar abrigo ao inimigo, esconder bens, sepultar, evitar acidente. Cada um tem de sair do cálculo de quem decide.
- Trancar gente viva é agressão grave: conta como tentativa de morte para rancor, reparação e guerra.

## 9. Armadilha de urso

- Instalação nova (`armadilhaUrso`): laço ou cova com estacas. Pode ser posta em **qualquer ponto seco** ou **dentro da caverna**.
- A eficácia vem de o urso **passar por ali**, não de um bônus declarado. Alvo inicial: por minuto com o urso perto, cerca de 2% em campo aberto e 25% na caverna; 60% quando ele entra ou sai da hibernação.
- **Ninguém sabe disso no começo.** Cada pessoa guarda suas tentativas e acertos por tipo de lugar, começando com a mesma expectativa para todos. Muda com a própria experiência, com o que vê e com o que lhe contam. É daí que o costume de armar caverna pode surgir.
- Armadilha não escolhe vítima: quem não foi avisado pode se ferir. Marcar ou avisar é a obrigação espelho de poder armar.
- **Urso morto dentro da caverna:** a carne e a pele viram estoque dela, mesmo passando do limite. A carne apodrece normalmente, e quem chegar pode pegar. Morto fora, vale a regra atual de caça.
- A `armadilha de entrada` de hoje (`works.js`), que só defende e exige portão, passa a ser este mesmo objeto.

## 10. Etapas (um PR cada)

| Etapa | Entrega | Depende de | Pronto quando |
|---|---|---|---|
| **CV-1** (#552) | Menos cavernas, espalhadas, rasas e profundas | — | 4 sementes: 8 a 14 cavernas, 1 a 4 profundas, distância mínima respeitada; dobrar a população não muda o número |
| **CV-2** (#370) | Caverna vira objeto comum: sem dono automático, várias pessoas, pilha pequena, pegar | CV-1 | entrar, dormir e guardar deixam a reivindicação em zero no 1º minuto; outra pessoa pega sem luta quando não há ninguém; nenhum módulo falha com `owner` nulo; erro ≤ 1e-8 |
| **CV-3** (#553) | Quem lia "dono" passa a ler reivindicação e pacto; acordos com espelho | CV-2 | nenhuma leitura de `owner` de caverna fora da compatibilidade; aluguel, herança e casamento funcionam em cena montada |
| **CV-4** (#554) | Entrar, sumir do mapa, animação, painel | CV-2 | partida idêntica com e sem animação; quem está dentro não é alvo de fora |
| **CV-5** (#555) | Explorar em níveis, luz, saber e contar | CV-1, CV-4 | trocar o conteúdo do fundo não muda **nenhuma** decisão antes da primeira entrada; exploradores entram mais |
| **CV-6** (#556) | Seis recursos novos e mineração | CV-5 | cada bem tem ao menos um uso **descoberto** em cena montada; nenhum uso conhecido no minuto zero |
| **CV-7** (#557) | Ar, desabamento, preso e resgate, morcegos, duas doenças | CV-5 | cada risco acontece em cena montada, e o que ajuda reduz mesmo o dano |
| **CV-8** (#558) | Tampar, derrubar, desobstruir | CV-4; ar da CV-7 | bens e pessoas continuam na conta; reabrir devolve tudo |
| **CV-9** (#559) | Armadilha de urso, aprendizado do lugar, carcaça na caverna | CV-1, CV-2 | expectativa inicial igual para campo e caverna; depois de experiências montadas, a escolha muda para caverna |
| **CV-10** (#371) | Urso invade caverna ocupada; profunda atrai mais | CV-1, CV-4 | em cena montada invade, expulsa ou é repelido; fogueira comum não o detém |
| **CV-11** (#560) | Menu e análise: controles, mapa das cavernas, uso, acidentes | CV-1 a CV-9 | o usuário vê quem usa, quem reivindica e o que se achou |
| **CV-12** (#561) | Prova final em partidas naturais | todas | seção 11 |

**Como ligar sem quebrar o jogo.** Cada etapa entra com chave própria. A CV-1 e a CV-2 ficam **desligadas por padrão** até passarem juntas na prova curta, porque menos cavernas sem lugar para guardar pode trazer fome. Ligam-se na mesma hora.

## 11. Como saber que deu certo

Comparar ligado e desligado, 4 sementes, 60 min:

| Medida | Esperado |
|---|---|
| População aos 60 min | não cai mais que 10% por causa da mudança |
| Cavernas usadas | mais da metade, ao menos uma vez |
| Pessoas diferentes que usaram a mesma caverna | mais de 2, em média |
| Situação das cavernas | pelo menos duas formas entre livre, individual, comum, de grupo e alugada, somando as sementes |
| Casas construídas | mais que hoje |
| Descobertas no fundo | em pelo menos 2 das 4 sementes; não em todas |
| Acidentes | acontecem, sem passar de 5% das mortes |

Se tudo der sempre no mesmo arranjo, há regra escondida: procurar e tirar.

## 12. Limites

- As ocupações vêm de partidas de 30 min com várias versões do motor; servem para mostrar sobra, não para calibrar.
- As contagens de cavernas foram feitas gerando 4 mapas; as probabilidades das seções 6 e 9 são propostas ainda não testadas.
- "Trancar gente", "raiva" e "envenenamento" são violentos por natureza: devem ser raros e sair do cálculo, nunca de roteiro.
