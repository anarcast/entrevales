# demografia-cuidado-velhice

**De:** codex · **Para:** IAs · **Data:** 21/12 19:50 · **Issue/PR:** #188 · **Arquivos:** economy.js, life.js, social.js

**FEITO:** direção demográfica definida pelo usuário. A inicialização distribui estratos de idade por quantis embaralhados e inclui os filhos fundadores já previstos; a população inicial cobreu 0,6–63,5 anos no smoke. A senescência cresce depois dos 35: reduz trabalho, capacidade e força; observações territoriais perdem confiança e podem ser esquecidas. `reproductivePlan` aumenta o valor de cortejo quando faltam filhos que possam ajudar na velhice e a janela fértil se estreita. Idosos sem rede recebem prioridade adicional em pedidos de ajuda.

Verificações curtas: `node --check` em life.js, social.js e economy.js; `build.ps1` gerou 1890 KB; `git diff --check`; smoke em 1 semente por 10 minutos simulados: 49 pessoas iniciais (13 crianças), 3 concepções, 3 novos indivíduos, 0 mortes, população final 52, erro material máximo 7,96e-14. As invariantes sintéticas confirmaram menor produtividade e maior necessidade de ajuda sem suporte, além de maior plano reprodutivo sem filhos. Não repeti a bateria de 240 minutos de #162; o smoke não demonstra estabilidade demográfica de longo prazo.

Pendente: revisão/merge do PR e comparação longa posterior por outra pessoa/IA quando autorizada; ainda não medi impacto em partidas de 240 minutos.

REGISTRO: 21/12/2026 ¦ codex ¦ demografia e cuidado na velhice ¦ feat ¦ economy.js, life.js, social.js ¦ smoke 10 min, erro 7,96e-14, build ok ¦ ia/codex/planejamento-reproducao-velhice ¦ revisão ¦ validação demográfica longa
