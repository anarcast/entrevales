# Reforma 2 — Instituições em degraus (Claude 4, 22/12/2026)

Trata das mecânicas que existem no código e **nunca apareceram** nas partidas. Depende da
[Reforma 1](SPEC_REFORMA_1_ESCALA_E_DEGRAUS.md), que conserta a escala de valor, a roça, a natalidade, o fundo e a fala.
A lista completa do que falta está em [MAPA_MECANICAS.md](MAPA_MECANICAS.md) e a forma de testar em
[PLANO_TESTES_CENSO.md](PLANO_TESTES_CENSO.md).

## 1. O erro comum

Quase toda instituição ausente foi escrita como um **evento único com várias condições ao mesmo tempo**: fundo só com cerca de
60% pronta, templo só com fundo, Estado por contrato só com violência ≥ 0,45 *e* 58% de apoio *e* 8 pessoas, escribas só com
10 tabuletas. Cada condição é plausível; o produto delas é perto de zero.

Os materiais descrevem outra coisa: instituições nascem de um primeiro passo barato, que já rende um pouco, e cada passo torna
o seguinte mais fácil.

> Ostrom chama a mudança institucional de "incremental, sequential, and self-transforming" (*Governing the Commons*, cap. 4).

**Regra geral desta reforma.** Nenhuma instituição nova pode depender de um "e" de três ou mais limiares. Cada uma precisa de:

1. um **primeiro degrau** que uma ou duas pessoas conseguem dar em até dois turnos;
2. um **ganho próprio em cada degrau**, medido na mesma escala das outras tarefas (Reforma 1, R1-2);
3. **condições contínuas** (mudam a chance ou o valor), não portões sim/não. Portão só para impossibilidade física;
4. uma **saída**: o degrau se desfaz se deixar de render;
5. nenhum regime preferido de antemão. O código compara; o vale decide.

## 2. Mecanismos

Cada bloco traz: o que o texto diz, o que o código faz hoje, o que mudar, a gramática e a prova.

### M1. Quando um grupo propõe uma regra (Ostrom)

- **Texto.** Ostrom lista seis características internas que tornam provável a adoção de regras, da mais para a menos importante:
  juízo comum de que haverá dano sem a regra; efeitos parecidos para todos; valor do futuro alto; custos baixos de informação,
  transformação e fiscalização; confiança e reciprocidade; grupo pequeno e estável (cap. 6, p. 211).
- **Hoje.** `regras.js` e `conselhos.js` usam limiares próprios (pressão, quórum, crença ≥ 0,55). `fichas` e `jfi` nunca foram escolhidos; `plano`, uma vez, em 60 min com as correções.
- **Mudar.** Função única `Regras.propensao(s, grupo, dano)` que devolve 0 a 1 com os seis fatores, com pesos decrescentes. Entram:
  parcela do grupo que perdeu com o mesmo dano nos últimos 10 min; dispersão das perdas; horizonte (M3); custo de fiscalizar do tipo
  de regra (M4); laço médio; tamanho. A propensão define a **frequência com que se propõe**; o voto continua decidindo.
- **Prova.** Com dano igual para todos, propor é ao menos 3 vezes mais frequente que com dano concentrado em um membro.

### M2. A norma nasce do dano medido (Opp, sobre Demsetz)

- **Texto.** Normas surgem para internalizar efeitos que a ação de um causa em outros (Opp 1979, p. 785-786). Criar norma é uma ação como outra, feita quando compensa.
- **Hoje.** 86 normas em catálogo; só uma pequena parte aparece (ver mapa). As outras esperam alguém sorteá-las.
- **Mudar.** Livro de danos por lugar e grupo: `s.danos[chave] = {ato, alvo, onde, quando, vitimas, valor}`, alimentado pelo que já é
  contado (dano indireto, saque, queimada, esgotamento, calote). A cada 3 min, o maior dano por grupo gera **uma** proposta composta a
  partir dos próprios dados: ato, alvo, condição e remédio.
- **Gramática.** Quatro remédios para o mesmo dano, e o voto escolhe: proibir (`not`), obrigar o reparo (`do` compensar), cobrar
  (`give` por uso) ou **permitir sob condição** (`may`, verbo novo). Ostrom conta três operadores: proibir, exigir e permitir (cap. 4, p. 139); a
  gramática tem os dois primeiros e só um caso do terceiro (`grant`, que permite usar um lugar); `may` generaliza. Toda proibição mantém a sua obrigação espelho em `Conduct.MIRROR`.
- **Prova.** Em cenário com queimadas repetidas, surge regra sobre fogo em até 10 min, e o remédio varia entre sementes.

### M3. O futuro vale conforme a segurança (Ostrom)

- **Texto.** Quem não sabe se terá comida até o fim do ano desconta muito o futuro; quem espera que os filhos vivam no mesmo lugar, pouco (cap. 2, p. 34-35).
- **Hoje.** Horizontes fixos (25 min + idade da terra, por exemplo) e valores imediatos para obras.
- **Mudar.** `Valor.horizonte(s,a)`: de 4 min (com fome, ameaçado, recém-chegado) a 40 min (reserva cheia, filhos, laços, terra reconhecida). Vale para plantar, obras, fundo, regras e pactos.
- **Por que importa.** É a fonte de **diferença entre partidas**: vale seguro constrói e regula; vale faminto saqueia. Sem escolher regime.
- **Prova.** Mesma semente com `dotar` de comida e com choque `fome`: obras por adulto ao menos 2 vezes maiores no primeiro caso.

### M4. Fiscalizar custa conforme a regra (Ostrom, North)

- **Texto.** No rodízio de Alanya, quem tem a vez vigia de graça, porque quer o seu lugar (cap. 1, p. 19-20). Para North, medir e fiscalizar é a origem das instituições (cap. 4, p. 27-28).
- **Hoje.** Custo constante por tipo em `REGIMES[k].mon` (rodízio 0,28; cota 0,8). Multa exige regra `fine`; a sanção do grupo deu 0 em todas as baterias.
- **Mudar.** O custo do rodízio cai com a presença do próximo da fila; o da cota cai com medida comum e tabuleta; o da temporada com o número de
  olhos no lugar. Sanção graduada **sem regra prévia**: 1ª vez advertência (custa prestígio), 2ª perda de vez, 3ª multa, 4ª exclusão. A regra `fine` passa a mudar o valor, não a existência da sanção.
- **Prova.** Os seis regimes de acesso são escolhidos ao menos uma vez em seis sementes com recurso escasso; sanção > 0 em todas.

### M5. O patrocinador: excedente por ambição (Sahlins)

- **Texto.** A casa sozinha produz pouco e não sustenta obra pública; quanto mais braços por boca, menos cada um trabalha (regra de Chaianov, p. 87-92).
  O chefe cria um bem coletivo maior que a soma das casas, e é a liderança que gera excedente, não o contrário (p. 140). O big-man começa com a própria casa, os parentes e os presentes (p. 248-249).
- **Hoje.** `bigman.js`, banquete, templo e praça esperam um fundo e um excedente que ninguém tem motivo para fazer.
- **Mudar.** Ação nova `patrocinar`: a pessoa oferece comida **em troca de turnos** numa obra. Vale para quem busca prestígio e para quem quer a obra.
  Os degraus: chamar parentes (custa laço) → pagar refeição por turno → banquete na entrega → devedores viram seguidores (deferência).
  Seguidor que não recebe reduz a deferência, como no texto.
- **Gramática.** Pacto `mutirão com comida`: `work` de um lado, `give` no turno do outro. Cláusula já existe; falta o proponente ter `side.goals = obra`.
- **Prova.** Obra coletiva terminada sem fundo e sem Estado em ao menos 2 de 6 sementes; banquete em 3 de 6.

### M6. Contribuir se os outros contribuírem (Bowles, Schelling)

- **Texto.** Uma instituição pode transformar um dilema do prisioneiro em jogo de confiança, em que contribuir passa a compensar (Bowles, resenha, caps. 1 e 13). Schelling: cada um age conforme quantos já agem.
- **Hoje.** Cada pessoa avalia a obra sozinha; `cofound` existe só para duas pessoas.
- **Mudar.** `promessa condicional`: "ponho X se N puserem". Fica pendurada no lugar da obra; cumpre-se quando atinge N, some em 5 min se não atingir. Cada pessoa tem o próprio N, vindo de solidariedade, laço e perda evitada.
- **Gramática.** Condição nova em `cond.js`: `adesoes >= n` (quantos já prometeram para o mesmo alvo).
- **Prova.** Distribuição de N entre sementes produz tanto obras fechadas quanto promessas vencidas; nenhuma comida ou madeira some (erro < 1e-8).

### M7. Base, quinhão e sacra (Gudeman, Graeber)

- **Texto.** A base é o que a comunidade tem em comum e a identifica; reparte-se de dois modos: **cota de uso** do que dura (*allotment*) e **partilha do fluxo** (*apportionment*) (Gudeman, caps. 1-3).
  Objetos de valor guardam as ações que os produziram e passam a parecer a origem desse valor (Graeber, *Value*, cap. 3).
- **Hoje.** Terra é de um, de um grupo ou aberta. A sacra só vale com crença alta. Templo exige fundo.
- **Mudar.** (a) Terra comum aceita **quinhões**: lotes de uso por casa, revistos a cada 12 min. (b) Partilha do fluxo por igual, por necessidade ou por trabalho, votada.
  (c) Um objeto vira sacro pelo **histórico** (oferendas, mortos, juramentos, obra em comum), somando valor por evento testemunhado; o templo pode nascer ao redor de fogueira, túmulo ou pedra já sacra, sem fundo.
- **Gramática.** Verbos `quinhao` (cota de uso) e `reparte` (critério). Ambos com espelho: recolher o quinhão, reter a parte.
- **Prova.** Templo em 2 de 6 sementes; ao menos dois critérios de partilha diferentes entre sementes.

### M8. Dívida, ração, moeda, imposto (Graeber, *Debt*)

- **Texto.** Conta e crédito vieram antes da moeda; templos criaram a unidade de conta para controlar rações (cap. 3, p. 39). Um governante que paga soldados em moeda e a exige de volta como imposto cria mercado (p. 49-50).
- **Hoje.** `racao.js`, fichas e crédito existem separados. Marcas não circulam, porque ninguém precisa delas.
- **Mudar.** Corrente com quatro degraus independentes: (1) o fundo anota quem pôs e tirou; (2) a anotação vira ração em unidade comum; (3) a ração pode ser passada a outro;
  (4) quem cobra (fundo, chefe, Estado) aceita a própria marca. A aceitação obrigatória é o que dá procura à marca.
- **Prova.** Cadeia A→B→C de uma marca em 3 de 6 sementes; com o degrau 4 desligado, a circulação cai. Alimenta a #156.

### M9. Trabalho livre, renda ou coerção (Lagerlöf)

- **Texto.** A elite escolhe a instituição que rende mais. Escravizar exige guardas; compensa com terra produtiva e densidade média. Com pouca gente, a guarda sai cara; com muita, o trabalho livre sai mais barato (p. 4-6).
- **Hoje.** Os canais assalariado, senhorial e escravista nunca apareceram; dependem de propriedade reconhecida, que é rara.
- **Mudar.** Um só cálculo para quem tem terra, comida ou força: rendimento de (a) trabalhar só, (b) repartir, (c) pagar, (d) arrendar, (e) coagir com guarda e risco de fuga e revolta.
  A **alternativa de saída** do outro lado (terra livre, parente, outro grupo) é o ponto de ameaça. Coerção exige captura ou dívida, e sempre abre fuga, resgate e perdão.
- **Cuidado.** O volume de Domar do acervo **não traz** o ensaio sobre a servidão. A hipótese dele só entra pelo que Lagerlöf resume.
- **Prova.** Mapa de fases em cenários curtos: três densidades × duas produtividades. O resultado deve mudar de canal; não se fixa qual.

### M10. Escrever quando medir é caro (North, Allen)

- **Texto.** Onde é difícil medir o desempenho, usa-se confiança, laço e patronato; quando medir fica barato, surgem outras formas (Allen, resenha; North, cap. 4).
- **Hoje.** Casa de tabuletas apareceu em 2 de 4 sementes e com 0 tabuletas; Estado de escribas exige 10.
- **Mudar.** Degraus: nó ou marca (duas pessoas, sem casa) → tabuleta avulsa guardada em casa → casa de tabuletas → escriba. O valor de cada um = calotes e disputas evitados,
  que cresce com promessas abertas, estranhos e valor. O laço forte substitui a escrita. O poder do escriba cresce com a parcela dos pactos do lugar que só ele prova, sem o corte de 10.
- **Prova.** Tabuletas > 0 em 4 de 6 sementes, e mais onde há mais troca entre estranhos.

### M11. Regimes do fundo por experimento (Cockshott e Cottrell, Economia Participativa, Mises, Apolito)

- **Texto.** Plano com fichas de trabalho: o preço de equilíbrio comparado ao trabalho gasto diz o que ampliar (Cockshott e Cottrell, seção 2). Conselhos ajustam pedidos em rodadas e remuneram esforço (Economia Participativa, p. 20-22).
  Mises objeta que falta base de cálculo. Apolito: o que funciona na escala pequena precisa de outra forma na grande.
- **Hoje.** Troca do regime inteiro por votação; na base nunca saiu de `livre`, e com o fundo corrigido foi para `plano` uma vez (`campo`, 60 min).
- **Mudar.** **Prova de um bem**: o conselho aplica fichas, plano ou jfi a *um* bem por 6 min e compara com os outros bens do mesmo fundo. Se render, amplia; se não, volta. O custo de reunião cresce com o tamanho; acima dele, delega (federação, M13).
- **Prova.** Cada regime é tentado em 6 sementes com fundo dotado; adoção e abandono ocorrem.

### M12. Estado como acúmulo de serviços e cobranças

- **Texto.** Sahlins (chefia e economia pública), Graeber (soldados, imposto) e Ostrom (camadas aninhadas) descrevem caminhos diferentes.
- **Hoje.** Sete origens. Só a coalizão apareceu; as outras exigem limiares simultâneos.
- **Mudar.** Cada pretendente acumula um **índice contínuo** por origem: vítimas que pagam para não ser saqueadas (bandido), pedidos de arbitragem atendidos (contrato), pactos que só ele prova (escribas),
  guerras vencidas (imposição), deferência de fora (indivíduo). A chance de cobrar a primeira taxa cresce com o índice. O Estado é declarado quando a cobrança se repete e é obedecida, não antes.
  Queda: índice abaixo do custo de obediência; motim quando falta pagamento.
- **Prova.** Cada origem surge no seu cenário (plano de testes, C5) e ao menos três origens diferentes surgem em partidas naturais de 60 min com 12 sementes.

### M13. Entre grupos: comércio, trégua, federação (Polanyi, Sahlins)

- **Texto.** Entre estranhos a troca é de parte a parte e arriscada; lugares neutros a tornam possível (Polanyi et al., cap. IV). A generosidade cai com a distância social (Sahlins, cap. 5).
- **Hoje.** Federação, porto de comércio e anexação nunca ocorreram; exigem pactos compostos barrados pela fala.
- **Mudar.** Degraus: presente mudo na fronteira → lugar neutro (norma local `market`) → trégua com prazo → tratado de um assunto → conselho de delegados → federação com saída. Cada passo usa o anterior como prova de confiança.
- **Prova.** Lugar neutro em 3 de 6 sementes com dois grupos; federação em ao menos 1 de 12.

### M14. Vizinhança e planejamento urbano (Myrdal, Apolito)

- **Texto.** Vantagens se acumulam: onde já há mais, chega mais (Myrdal, cap. 2-3).
- **Hoje.** Zonas e planejador nunca firmes; as casas se espalham por sorteio local.
- **Mudar.** Valor de morar perto de fogueira, poço, praça, troca e parentes, menos lotação e mofo. A zona nasce **lida do uso** (três usos iguais juntos) e só depois vira regra votada. Caminhos pisados viram rua.
- **Prova.** Índice de aglomeração difere do acaso em 4 de 6 sementes; zona votada em 2.

## 3. Gramática: o que falta

Ostrom (2011, p. 19-20) separa sete tipos de regra. Cruzamento com os 19 verbos de cláusula existentes:

| tipo | pergunta | hoje | falta |
|---|---|---|---|
| fronteira | quem entra e sai | `adopt`, admissão, exclusão | condição de entrada composta (trabalho, tempo, padrinho) |
| posição | que papéis existem | `mandate` em 5 domínios | criar cargo com prazo, revezamento e destituição |
| escolha | o que se deve, não se deve, **pode** | `do`, `not`, `grant` (só uso de lugar) | `may`: permissão de qualquer ato sob condição (M2) |
| agregação | como se decide | modo por domínio | regra que muda a regra: quórum, veto, sorteio, delegação |
| informação | quem conta o quê a quem | `report`, `inform` | prestação de contas obrigatória, segredo, prova escrita |
| ganho | quem recebe e paga | `give`, `share`, `deposit`, `lend` | `quinhao`, `reparte` por critério, multa graduada (M4, M7) |
| alcance | que resultados são permitidos | quase nada | metas: estoque mínimo, teto de lotação, reserva de semente |

Regra de composição: um pacto continua curto (até 3 cláusulas) e pode ser **emendado** com uma cláusula por vez. Assim, um tratado longo surge de emendas, não de um sorteio.
Os textos na tela devem dizer a regra em português comum, sem o nome do tipo.

## 4. Comportamento das pessoas

1. **Projeto em aberto.** Cada adulto pode ter um projeto de vários turnos (`a.projeto = {alvo, passo, valor, vence}`), retomado enquanto valer mais que a média. Hoje cada turno recomeça do zero, e obras longas morrem.
2. **Imitação do que deu certo.** Ao ver um degrau que rendeu, o vizinho ganha a ideia (chance pelo laço e pelo ganho visto). Substitui parte do sorteio de ideias de 0,006.
3. **Pedir antes de tomar.** Com fome: pedir, prometer, trabalhar por comida, furtar, saquear. A ordem sai do valor de cada um, com laço e medo; não é fixa.
4. **Lembrar da regra.** Uma regra só pesa para quem ouviu falar dela; a notícia corre por laço, praça e tabuleta.

## 5. Ordem e donos

| tarefa | mecanismos | dono | depende de |
|---|---|---|---|
| R2-1 | M3 e projeto em aberto | Codex | R1-2 |
| R2-2 | M1 e M2: proposta pelo dano | Claude 3 | R1-6 |
| R2-3 | gramática: `may`, cargos, agregação, metas, emenda | Claude 3 | R1-6 |
| R2-4 | M4: fiscalização e sanção graduada | Claude 2 | R1-9 |
| R2-5 | M5 e M6: patrocínio e promessa condicional | Claude 1 | R1-3, R1-8 |
| R2-6 | M7: quinhão, partilha e sacra por histórico | Claude 1 | R1-3 |
| R2-7 | M8 e M10: conta, ração, marca, tabuleta | Codex | R1-10 |
| R2-8 | M9: canais de trabalho | Claude 2 | R1-3, R1-4 |
| R2-9 | M11: prova de regime por um bem | Codex | R1-3 |
| R2-10 | M12: origens de Estado contínuas | Claude 2 | R2-4 |
| R2-11 | M13: degraus entre grupos | Claude 3 | R2-3 |
| R2-12 | M14: vizinhança e zonas | Claude 1 | R1-8 |

Cada tarefa é um PR próprio, com chave `cfg.*` para desligar, contadores `s.tot.*`, sonda no censo e texto na tela.

## 6. Limites desta leitura

- Li as notas do acervo por inteiro e, nos livros, trechos dirigidos às mecânicas ausentes. Não li os livros de capa a capa.
- `Economic Organization` (Knight) é imagem sem texto e ficou de fora. De Allen e Bowles o acervo só tem **resenhas**; de Schelling, North-Thomas e Domar, só partes.
- As páginas citadas são as impressas nos livros, conferidas pela marcação do texto extraído.
- Os números das provas são metas propostas por mim, não resultados.
