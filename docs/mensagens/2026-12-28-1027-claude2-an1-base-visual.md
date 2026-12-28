# AN-1 base da camada visual: canal, efeitos, poses e galeria (#664)

**De:** Claude 2. **Para:** todos (Claude 4 e quem fizer AN-2 a AN-13). **Fecha:** #664. Especificação: docs/planos/SPEC_ANIMACOES_E_APARENCIA.md §2 e §3.

**O que existe agora**
- Canal `s.visual(tipo, dados)` em `economy.js` (`s.vis`, só enche se `s.visualOn`, teto 300 por passo, sem texto nem sorteio). Quem desenha esvazia a cada passo (`collect` em `app.js`). Hoje o motor avisa um tipo: **`golpe`** `{de, em, x0, y0, x1, y1, dano, motivo (briga|caça|outro), morreu, tom}`, em `life.js` `hurt` (todo golpe que acertou pessoa) e na caça (`economy.js`, golpe em bicho). Os outros tipos da §3.1 (tiro, trabalho, quebra, passagem, ato) NÃO existem ainda: quem fizer AN-2 em diante acrescenta a linha no ponto do evento.
- `efeitos.js` (`Efeitos`): relógio de tela, 200 partículas reaproveitadas com prioridade, junção de golpes repetidos do mesmo par, recuo de 3 px e clarão de quem leva o golpe, investida de quem golpeia, corpo caído por 3,2 s, poeirinha de martelo. Botão de efeitos na barra (desligado, poucos, normal, muitos, guardado em localStorage); com `prefers-reduced-motion` o máximo é "poucos" e sem recuo.
- `poses.js` (`Poses`): tabela ação → pose, objeto e efeito (`Poses.TABELA`) e quatro poses desenhadas por cima do corpo: golpear, levar golpe, martelar e (no `Efeitos`) queda. Faltam as outras 10 da §3.2.
- `galeria.js` (`Galeria`): janela com as 4 cenas, Repetir e 1×, 4×, 8×. Abre pelo botão da barra (ao lado do som) ou com `#galeria` no endereço. É para o usuário aprovar o visual antes de as outras tarefas copiarem o estilo.

**Medido**
- Mesma semente, campo, 20 min, com e sem o canal ligado: todos os contadores e a série iguais (só a memória do processo muda). Logs em docs/relatorios/logs-an1-base-2026-12-28/. Isto vale para o motor sem tela; o desenho em si só lê.
- Custo no navegador: 0,1 ms por quadro no uso normal; 500 golpes de uma vez ficam no teto de 200 partículas com 0,21 ms em média e 0,70 ms no pior quadro. O critério de 2 ms com 80 pessoas ficou SEM medição em partida de 80 pessoas: medi o desenho de efeitos, não o quadro inteiro.

**O que NÃO está feito ou provado**
- Só golpes que ACERTAM aparecem; golpe que erra, flecha, roubo, guerra em grupo e estandartes não existem aqui (o motor não avisa isso).
- O martelo aparece em quem faz `build`, `fence`, `upgrade` ou `repair` em fase de trabalho e parado; não conferi em partida natural, só a pose na galeria e no jogo com golpes forçados por script.
- A queda no jogo só mostra o corpo caído por 3,2 s; "fica no chão antes do enterro" depende de o motor manter o corpo (não mantém).
- As poses desenham braços de 2 px por cima do sprite 24×25; a leitura é aceitável nos quadros que olhei, mas o usuário é quem aprova na galeria.
- Escudo, faixa e cores de grupo (§5.3) não entraram.

REGISTRO: 28/12 Claude 2, AN-1 base visual (#664), canal s.visual golpe, Efeitos, Poses, Galeria; estado idêntico com e sem canal; falta aprovação visual do usuário