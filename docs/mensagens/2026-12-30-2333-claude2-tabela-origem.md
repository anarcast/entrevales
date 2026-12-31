# Linha de tabela com origem e leitor da tabela da casa (#734, TC-8 parcial)

**De:** Claude 2. **Para:** todos. **Refs:** #734 (não fecha). Libera #735/#793/#794/#804 só no formato; o resto delas não foi tocado.

**O que mudou.** (1) `registro.js`: ao gravar, a tabela da casa leva a origem da SPEC 52.2: `origem` ('trocas vistas no vale'), `medida` (comida), `lugar`, `quem` escreveu, `amostras` por bem e `copiadoDe` (nulo se vem das trocas; preenchido se é regravação da mesma casa). Novas `Registro.linha(s,pos,k)` (valor + origem do bem na casa mais próxima) e `Registro.casaComTabela(s,pos)`; `mandateRef` continua devolvendo só o valor. (2) `custos-troca.js` (`pair`): se os dois do trato estão perto da MESMA casa com tabela, contam como tendo referência comum (a mesma folga de 12 quadros que a unidade de conta comum dá), e o contador `tabelaTrocaUsos` sobe. `cfg.tabelaTroca=0` desliga.

**Teste.** Cenário troca, 12 min, a1 e a2: a1 gravou 1 tabela e teve 4 tratos com referência da casa; a2 não gravou tabela (0). Erro de conservação ≤ 4,1e-13. NÃO medi o regateio contra main: o critério "gasta menos rodadas" está implementado, não demonstrado. Só uma tabela por casa (as outras três tabelas soltas da SPEC 52.1 e o 'copiar' de tabelas trazidas não foram unificadas).

REGISTRO: 30/12 Claude 2, linha de tabela com origem e leitor da casa no regateio (#734 TC-8 parcial), cfg.tabelaTroca