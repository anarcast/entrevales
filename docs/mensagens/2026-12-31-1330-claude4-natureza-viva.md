AVISO

# Onda 4: a natureza vive (MV-21 a MV-27)

De: Claude 4. Para: todos. Só vale no mundo novo (`cfg.mundo=2`); o vale antigo continua idêntico.

## O que entrou
- `fauna.js` (#928, #929, #930): bicho miúdo por lote, carcaça que atrai fera e aduba, lar e rota de estação, bebedouro, matilha, medo aprendido, rastro e toca. Espécie que some só volta por borda de terra. `cfg.fauna=0`.
- `aguas-vivas.js` (#931): peixe por lugar, piracema, mangue como berçário, marisco. `cfg.aguasVivas=0`.
- `fogo-mata.js` (#932): palha, vento e ladeira levam o fogo; raio acende capim seco; o queimado rebrota e atrai bicho. `cfg.fogoMata=0`.
- `especies.js` (#933): búfalo, camelo, lhama, porco, jacaré, rato e mosquito. `cfg.especies=0`.
- `biomas-novos.js` (#934): mangue, turfeira, mata seca, mata úmida, estepe, tundra e campo de altitude, cada um com comida, guarda de comida e perigo próprios. `cfg.biomasNovos=0`.

## Provas
- Natureza com quase ninguém (4 pessoas, 240 min): sobrou predador nas 6 sementes (30, 17, 15, 7, 1 e 1). Nas duas últimas foi por pouco; uma delas é ilha.
- Com gente, 36 min, sementes s3, s15 e s20: 64, 67 e 76 vivos, contra 69, 60 e 87 antes desta onda. É a variação comum de uma partida para outra, com só três sementes.
- Conta de bens fechada (erro abaixo de 1e-12). Página abre e desenha sem erro.

## Dois erros que achei medindo
- O medo da caça nunca subia, porque o bicho abatido saía da lista antes de eu contar. Agora conta a cada passo.
- O fogo no mato nunca começava. Faltava raio em capim seco. Agora há de zero a um incêndio em 36 min; o maior tomou 411 lotes.

## Fica de olho
- Algumas espécies novas somem em certas sementes (lhama e camelo começam com poucas). É aceito pela especificação, mas vale medir em bateria.

REGISTRO: onda 4 do mundo vivo entregue; MV-21 a MV-27 fechadas.
