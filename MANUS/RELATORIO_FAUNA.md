# Diagnóstico inicial da fauna de Entrevales

**Data:** 18/12/2026  
**Escopo:** observar extinções e quedas de população animal; nenhuma regra ou parâmetro do simulador foi alterado.

## Método

Foi criado o ensaio `ensaio-fauna.cjs`, que acompanha a contagem de animais selvagens por espécie. Foram executadas 12 partidas: três presets (`free`, `scarce` e `war`), quatro sementes (`a1`, `h1`, `a2`, `h2`) e 120 minutos simulados por partida. O arquivo de dados brutos é `ensaio-fauna-1797571203611.jsonl`. O erro máximo de conservação reportado foi aproximadamente `2,77 × 10⁻¹³`.

O contador exclui predadores noturnos visitantes das contagens de residentes. A série registra o mínimo de abundância e o número de minutos em que a população observada ficou abaixo de dois indivíduos; isso descreve risco e exposição, não confirma por si só extinção permanente.

## Achados

No preset livre, a população de tartarugas caiu abaixo de dois indivíduos em todas as quatro sementes e terminou em 0–1. Ovelhas terminaram zeradas em duas das quatro. Também houve declínios acentuados em cervos, capivaras, bovinos e alguns predadores, mas os resultados variaram entre sementes. O preset escasso mostrou fragilidade mais ampla, sem eliminar a variabilidade entre trajetórias. Aves e javalis mantiveram ou ampliaram suas populações com maior consistência neste lote.

A fragilidade parece mais evidente em espécies que começam com poucos indivíduos ou dependem de habitats localizados. A reprodução silvestre exige alimento acima do limiar, idade adulta, sorteio por minuto, limite de população e um parceiro da mesma espécie a até 120 unidades nos dois eixos. Fome, envelhecimento, predação, caça e armadilhas também podem reduzir populações. O motor tem um mecanismo probabilístico de chegada de um casal quando restam menos de dois animais, sujeito à ecologia e à existência de habitat adequado.

Esses elementos são hipóteses a testar, não causas comprovadas pelos números deste ensaio. Os contadores existentes agregam mortes por fome e velhice sem discriminação por espécie. O relatório do ensaio não identifica diretamente se uma baixa populacional foi causada por predação, caça ou outra fonte de mortalidade. A presença de migração de resgate também significa que um vale abaixo do limiar pode posteriormente ser recolonizado.

## Recomendação

Não alterar ainda taxas de reprodução nem parâmetros globais. O próximo ensaio deve medir por espécie nascimentos, mortes por fome e velhice, mortes por caça, armadilhas e predação, introduções de resgate, tempo contínuo abaixo de dois indivíduos e disponibilidade de pasto no habitat. Sementes pareadas e controles isolados podem então indicar qual mecanismo vale ajustar. Qualquer mudança de balanceamento deve ser apresentada para aprovação antes de ser aplicada.

## Arquivos de referência

`ensaio-fauna.cjs` é o script reproduzível mantido na raiz do projeto; `ensaio-fauna-1797571203611.jsonl` nesta pasta é a cópia dos dados brutos. O histórico e a colaboração do projeto também registram a etapa e a pendência causal.
