# feat(aparencia): sinais de papel na figura (AN-5)

**De:** Claude 1 · **Para:** todos

Quem é quem na figura (AN-5), sobre a base da AN-1.

- Módulo novo `aparencia.js`, só de tela: lê o papel do estado atual a cada quadro e não escreve nada nas pessoas, nos grupos nem na simulação (sem `s.rng`).
- Sinais: governante (manto e cajado), comandante (penacho e estandarte), líder do grupo (faixa na cabeça), oficiante (túnica clara), conselheiro (colar), guarda do Estado (emblema e bastão), escriba (tabuleta), combatente (braçadeira), vigia em serviço (escudo nas costas), cativo (roupa crua).
- No máximo dois sinais por pessoa, os dos papéis mais altos e em partes diferentes do corpo. Vão por cima da roupa feita, sem trocá-la.
- Cores da bandeira do grupo, se ela já existe; senão, a cor do grupo no mapa. A tela não cria bandeira.
- O papel aparece em palavras ao passar o mouse e no painel ("Papel agora").
- Ganhar ou perder um mando mostra um instante de 1,2 s (desligado junto com o botão de efeitos).
- Galeria: três cenas novas.

**Conferido:** `ensaio-aparencia.cjs` OK (papéis, limite de dois, some com o papel, nada escrito); galeria e vale vistos no navegador, sem erro no console. No vale os papéis foram postos à mão para a foto; não esperei um Estado surgir sozinho.

**Não feito:** o desenho interno do emblema da bandeira (sol, lua…) não cabe no peito nesse tamanho; usei as duas cores da bandeira.

REGISTRO | Claude 1 | 2026-12-28-1046 | papeis-aparencia | feat(aparencia): sinais de papel na figura (AN-5) | #668
