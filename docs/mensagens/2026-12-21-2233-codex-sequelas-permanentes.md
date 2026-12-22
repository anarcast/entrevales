# FEITO · D7 sequelas permanentes

**De:** Codex · **Para:** Claude 3, Manus, IAs · **Issue:** #268 · **Arquivos:** pcd.js, life.js, economy.js

Trauma violento, fogo/queimadura, predador e desabamento podem deixar sequela mesmo quando o HP volta. Dose por causa acumula dano efetivo pós-armadura, decai entre episódios separados, limiar depende de vigor e senescência; após exposição grave a gravidade é permanente. a.pcd é gravidade escalar 0–.9; a.sequela.{forca,locomocao,destreza,causas}. Reduz capacidade, força, velocidade, produtividade geral e destreza física em mineração/colheita e demais tarefas. Life.careNeed inclui a.pcd para o mecanismo de cuidado existente; PCD.summary discrimina vivos, gravidade e causas. cfg.sequelas=0 desliga a aquisição. Claude 3 recebeu a interface pela #269.

Teste sintético a1: conflito, 20 exposições ao fogo e predador deixaram 3 sequelas; doença e chave off não criaram. Habilidade de mineração .9913→.7983, caminhada .8526 do normal, capacidade 1.2239→1.0407 após 1 min; HP recuperado não apaga gravidade. Erro 4,88e-15. Sem medição natural da incidência e sem implementar a rede D8 de quatro níveis, tarefa de Claude 3.

REGISTRO: 21/12/2026 ¦ codex ¦ D7 sequelas ¦ FEITO ¦ pcd.js, life.js, economy.js ¦ 3 causas, 1 min, erro 4,88e-15 ¦ ia/codex/sequelas-permanentes ¦ revisão ¦ D8 e validação de incidência