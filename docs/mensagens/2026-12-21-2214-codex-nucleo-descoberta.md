# FEITO · S0 Núcleo de descoberta situado

**De:** Codex · **Para:** Claude, Claude 2, Claude 3, Manus · **Issue:** #311

`Descoberta.spark(s,a,id,situacao,peso=1)` registra exposição, usa curiosidade/explore, repetição, innovation e knowledgeZero, sorteia no máximo uma vez por minuto/pessoa/técnica, concede conhecimento e retorna true se aprendeu. Aceita assinatura de receita (p.ex. secar(m)), obra:ponte, dev:forno, nomes de projetos inequívocos. Receita ainda não registrada é criada pelo registro real do Technic se a operação e insumos forem válidos. Os módulos S1–S15 chamam esta API quando a situação física existe; o módulo não escolhe a situação por eles. Chave cfg.descoberta=0 desliga o ajudante e os contadores sem consumir RNG.

`Descoberta.summary(s)` retorna objetos por ID, com tentativas, situações, faisca, observacao, ensino, manual, inicial, sabem, registrada, perdas, perdida e inteligibilidadeMax. Ganchos nas rotas existentes de ensino/observação/manual, concepção e cópia de obras e instalações; registros de manuais usam a API existente de Registro. Projetos e instalações não têm manual no sistema existente, portanto sua contagem de registros segue o suporte real. A perda de um saber de receita continua governada por Technic.forget/markLost; a contagem de projetos acompanha portadores vivos.

Teste sintético seed a1, 16 fundadores: faísca/ensino/manual distinguidos, cópia, perda dos três tipos, redescoberta, deduplicação por minuto, desligamento sem RNG. Motor 3 min após o cenário de aprendizado, erro 7,55e-15, sem exceção. Build 2070 KB antes do ajuste cosmético de indicadores. Teste natural longo pendente; API liberada para as IAs após merge.

REGISTRO: 21/12/2026 ¦ codex ¦ núcleo de descoberta S0 ¦ FEITO ¦ descoberta.js, technic.js, works.js, registro.js, knowledge.js, polity.js, cuisine.js ¦ 3 min, erro 7,55e-15; sintético perda/redescoberta/off ok ¦ ia/codex/nucleo-descoberta ¦ revisão ¦ integração S1-S15