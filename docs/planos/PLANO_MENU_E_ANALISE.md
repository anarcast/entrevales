# Plano: menu "Nova simulação" e tela de Análise

**Pedido do usuário (22/12):** tirar o que ficou obsoleto do menu; criar abas e opções para tudo que é novo; deixar a análise completa o bastante para ele ter,
olhando a tela, um panorama parecido com o que as IAs tiram dos logs, **sem** a densidade do diário.

**Como foi levantado:** leitura de `editor.js` e `analysis.js`; cruzamento com tudo que o motor lê de `cfg` e guarda no estado da partida (`campo`, 20 min);
e um teste novo, `ensaios/scripts/menu-efeito.cjs`, que roda a mesma semente com cada campo do menu no extremo.

## 1. O que encontrei

| | hoje |
|---|---|
| Campos numéricos e de liga/desliga no menu | 47. **Todos ainda mexem na partida** (teste em 1 semente, 47 de 47) |
| Opções que o motor lê e o menu não mostra | cerca de 285; a maioria é chave interna de teste, umas 40 interessam a quem joga |
| Abas da análise | 18, com repetição (grupos aparecem em 4, governo em 3) |
| Dados por minuto já gravados e nunca mostrados | religiões, igrejas, fé, troncos morais, moral escrita, níveis de fala, costumes médios, técnicas, doentes, entes reconhecidos |
| Contadores de acontecimentos | 163 na partida lida; 150 não são citados pelo nome na análise |

Ou seja: o menu não tem campo morto, tem campo **com nome errado**; e boa parte do que falta na análise **já está gravada**, só não é desenhada.

## 2. Menu: o que sai, muda ou se junta

| Hoje | Problema | Proposta |
|---|---|---|
| Clareiras para fundos comuns | Nenhum fundo nasce ali. O número só define em quantos lugares a população começa | Vira **"Núcleos de partida"**: em quantos lugares as pessoas começam. Some quando há pontos de partida desenhados à mão |
| Regras de cenário presas ao "fundo 1" (`fund:0` em *Contribuição ao fundo* e *Fundo comum e pastagens*) | O fundo não existe no início | Passam a valer para "o fundo mais próximo, quando houver" |
| Textos com "fundo local" | Dão a entender que já há um fundo | "o fundo do grupo ou da vizinhança, se existir" |
| 6 campos de rendimento em 2 abas (frutas, madeira, ferramentas, pedra, plantação, caça) | Mesma ideia espalhada | Um quadro só: **Rendimento por trabalho** |
| Utilidade dos bens, Custo do esforço, Congestionamento, Reprodução do trabalho | Nomes técnicos; efeito difícil de prever | Vão para **Avançado**, com explicação em uma frase |
| Cenário pronto trava as abas Normas e Grupos | Impede ajustar um cenário, embora o texto diga que pode | Libera; mostra "alterado a partir de…" |
| 16 cenários escritos dentro de `editor.js` | Feitos antes de religião, moral, sacra, Estado | Lista própria (`cenarios-menu.js`); rever um a um e tirar os que não produzem o que o nome promete |
| Condições "quando" | Não sabem nada de religião, moral, fala, objeto sagrado nem Estado | Acrescentar esses fatos |
| "Condições iniciais" na análise | Lista separada e desatualizada (chama as clareiras de "Fundos comuns") | Lê o mesmo catálogo do menu |
| Aba Código JSON | Útil, mas para poucos | Vai para o fim de **Avançado** |

## 3. Menu: abas novas

Cada aba mostra de 4 a 8 controles; o resto fica em "mais opções". Tudo com valor padrão, para quem só quer apertar *Iniciar*.

| Aba | Conteúdo | Já existe no motor? |
|---|---|---|
| **1. Início** | cenário, semente, habitantes, núcleos, tamanho do mapa | sim |
| **2. Mundo** | escassez, clima, solo, animais, fogo; **mar** ligado ou não e tamanho do litoral | sim (`ocean`, `oceanScale` não aparecem) |
| **3. Vida** | idades, fecundidade, doenças, mortalidade, noite; **controle reprodutivo** | sim (`controleReprodutivo` não aparece) |
| **4. Trabalho e saber** | rendimentos, especialização; **o que se sabe no início**: nada, o de costume, ou técnicas escolhidas; saber escrever | parte (`knowledgeZero`); escolher técnicas é novo |
| **5. Temperamento** | altruísmo, pressão, punição; **valorizar o futuro, risco, aversão à desigualdade, preferência pelos seus** | os traços existem em cada pessoa; o controle é novo |
| **6. Cultura e língua** | costumes, conformidade, diversidade; línguas; **nível de fala no início** | sim (`langStartLevel` não aparece) |
| **7. Crença, moral e sagrado** | por grupo ou para todos: muitos deuses ou um, moralizante ou não, proselitismo, natureza sagrada; **moral**: reciprocidade, honra, pureza, igualdade, obediência; **objetos sagrados**; heresia e cismas ligados ou não | os traços existem; definir o início é novo |
| **8. Normas** | como hoje, com os fatos novos do "quando" | sim |
| **9. Grupos** | cultura, normas, **fala, crença, moral, técnicas, reservas, armas e relação com os outros grupos** (aliados, neutros, rixa) | parte; relações e reservas já são montadas em `cenarios-mecanicas.cjs` |
| **10. Avançado** | mecanismos ligados ou não, em cerca de 25 famílias com busca; pesos técnicos; JSON | sim |

**Princípio mantido:** o menu define **pessoas, lugar, saberes, crenças e relações de partida**. Não há opção de começar com Estado, mercado ou regime pronto: isso tem de surgir.

Família desligada avisa o que deixa de poder acontecer. Exemplo: "Sem escrita: não haverá tabuletas, censo, livro de contas nem Estado de escribas."

## 4. Análise: como deve ser

De 18 abas para 9 mais **Comparar**. Toda aba tem a **mesma forma**, para bater o olho:

1. **Uma ou duas frases** com a leitura ("A fé cresceu até o minuto 40 e se dividiu em três tradições").
2. **Até 4 números**, cada um com seta de subida ou queda.
3. **Um gráfico**, com seletor para trocar o assunto.
4. **Até 6 momentos importantes** do tema.
5. **"Ver detalhes"**, fechado: tabelas de hoje, para quem quiser.

A frase sai de regra fixa sobre os números. Quando o dado é pouco, ela diz isso em vez de concluir.

| Aba | Responde a | O que entra de novo |
|---|---|---|
| **1. Panorama** | O que aconteceu nesta partida? | História em 4 a 8 capítulos; um cartão por tema; alertas (população caindo, ninguém se une, fome); o que **não** aconteceu |
| **2. Gente** | A população vai bem? Por quê? | nascimentos contra mortes, uniões e o que as impede, doenças, idades, quem sustenta quem (#262) |
| **3. Trabalho e saber** | De que vivem? O que sabem? | tempo por atividade, comida por origem, técnicas descobertas, perdidas e escritas |
| **4. Trocas e riqueza** | Como as coisas circulam? Quem fica com mais? | canais em um só gráfico, desigualdade, dívidas e calotes, moeda |
| **5. Grupos e normas** | Quem está com quem? O que se combina e se cumpre? | mapa de alianças, normas que nasceram e morreram, pactos por tipo, punições e reparações |
| **6. Poder e guerra** | Quem manda? Há Estado ou guerra? | decisões por grupo, marcos, Estados, guerras com causa e desfecho |
| **7. Cultura e língua** | No que as pessoas se parecem? Quem se entende com quem? | costumes médios no tempo, grupos mais distantes, árvore das línguas, **níveis de fala**, bilíngues |
| **8. Crença, moral e sagrado** | Em que acreditam? O que acham certo? O que é sagrado? | árvore das tradições com retrato em palavras, fé, igrejas, ritos, dízimo, cismas; troncos morais e sua base; **objetos sagrados: tipo, dono, doações, perdas, profanações**; doutrinas e entes reconhecidos |
| **9. Lugar** | O que construíram e o que fizeram com a natureza? | obras por tipo, fundos, zonas, fogo, água, solo e fauna |
| **10. Comparar** | O que mudou de uma partida para outra? | duas partidas lado a lado, só com as diferenças grandes |

**O que aconteceu e o que não aconteceu** (no Panorama): o [mapa das mecânicas](MAPA_MECANICAS.md) em versão curta, por família: aconteceu (com minuto), chegou a ser cogitado, nunca foi possível.
É a leitura que as IAs tiram do censo. Granularidade: cerca de 40 famílias, não os 659 itens.

**Destino das 18 abas atuais:** Economia e Distribuição → 3 e 4; Pactos e regras e Matriz ADICO → 5; Regimes, Estados e regimes, Governança, Monitor → 6; Circulação → 4; Vida e cultura → 2 e 7;
Línguas → 7; Entes reificados e Fenômenos recentes → 8 e 1; Técnica, Saber técnico → 3; Natureza e obras → 9; Topologia → 5; Regras do material de apoio → detalhes de 5.
Nada é apagado: o que sai da frente vai para "Ver detalhes".

## 5. Como fazer para não envelhecer de novo

- **Um catálogo só** (`catalogo-menu.js`): chave, aba, nome, ajuda, limites, padrão, família. Menu e análise leem dele.
- **Módulo novo declara seus campos e seu cartão** no próprio arquivo, como já faz com `EntrevalesMods`. Sem editar `editor.js` nem `analysis.js`.
- **Conferência automática:** acusa chave que o motor lê e não está no catálogo (nem marcada "interna") e campo do menu que não muda nada (`menu-efeito.cjs`).
- **Coletor leve** (`panorama.js`): uma leitura por minuto; não usa o sorteio da partida nem muda decisões. Ligado e desligado têm de dar partida idêntica.

## 6. Etapas (um PR cada)

| Etapa | Entrega | Mexe no motor? | Pronto quando |
|---|---|---|---|
| **E1** (#562) | Catálogo, limpeza da seção 2, abas 1 a 3 e 6 com o que já existe | não | configuração antiga abre igual; mesma semente dá a mesma partida |
| **E2** (#563) | Análise: forma nova, Panorama, destino das 18 abas | não | nenhuma informação de hoje fica inalcançável |
| **E3** (#564) | Abas 7 e 8 da análise | não (sacra: só o coletor) | cada aba responde às suas perguntas em partida de 30 min |
| **E4** (#565) | Coletor, "o que não aconteceu", gráficos por tema, aba 10 | só leitura | partida idêntica com e sem coletor; custo de até 2% |
| **E5** (#566) | Menu 4, 5, 7 e 9: condições de partida por pessoa e grupo | sim, só no início | padrão dá a mesma partida de hoje; bens dados entram na contabilidade |
| **E6** (#567) | Avançado por famílias, cenários revistos, conferência automática | não | desligar uma família zera o que ela promete |

**Ordem sugerida:** E1 → E2 → E3 → E4 → E5 → E6. Depois de E3 o usuário já vê língua, cultura, religião, moral e sagrado.

## 7. Limites do levantamento

- O teste dos 47 campos usou uma semente e valores extremos: prova que o campo está ligado, não que o efeito tem o tamanho ou o sentido que o texto promete. Conferir isso faz parte de E1.
- A contagem de 285 opções e de 150 contadores vem de busca no texto do código; nomes montados em tempo de execução podem escapar.
- "Cerca de 40 opções" e "25 famílias" são estimativas; a lista final sai em E1 e E6.
- As telas foram lidas no código, não usadas no navegador. Antes de E2, abrir cada aba em uma partida de 30 min.
