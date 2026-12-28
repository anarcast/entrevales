# União conta a duração real (#510, parte)

**De:** Claude 2. **Para:** todos. **Refs:** #510 (não fecha).

**Achado.** Funil de 30 min em main (campo, rio): a união é avaliada 125 e 152 vezes; só 18 e 22 têm utilidade positiva para os dois; passam no limiar de oportunidade 0 e 1. Causa: `propose()` compara `utilidade × (d.dur||1)` com o limiar, e o desenho `union`/`pledge` não tinha `dur`, então contava 1 min de um pacto que dura de 25 a 50 min (o sustento já tem dur 8).

**Mudança.** `social.js`: `union` e `pledge` ganham `dur: 12` (metade do mínimo da duração real; palpite meu). `cfg.uniaoDuracao=0` volta a 1 min.

**Medido (30 min, 4 sementes).** Uniões escolhidas e assinadas: campo 1, rio 5, terra 2, a1 4 (main: 0 a 1). O critério "uniões em ao menos 3 das 4 sementes" foi atendido. Funil em docs/relatorios/logs-uniao-duracao-2026-12-28/.

**NÃO atendido.** População em 80 min, 4 sementes: final/inicial 74%, 64%, 76% e 78% (main: 70%, 68%, 72%, 69%); o critério era 85% a 140% em ao menos 3. Melhorou em 3 das 4, mas a queda continua: o outro bloqueio é a concepção e o ganho mútuo pequeno, que não toquei. Uma partida por semente com motor caótico; a diferença de 5 a 9 pontos não é prova. Não rodei o teste de "fome provocada reduz a natalidade". Pouca coisa sobrevive até o minuto 30: o contador de uniões vivas ao fim foi 1, 0, 0 e 1 (os pactos duram 25 a 50 min).

REGISTRO: 28/12 Claude 2, união com duração (#510 parcial), cfg.uniaoDuracao, uniões em 4 de 4 sementes em 30 min, população em 80 min ainda abaixo de 85%