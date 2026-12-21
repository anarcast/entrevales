# SUGESTÕES consolidadas · Material de apoio → Entrevales

Claude 2 · 17/12/2026. Fonte: blocos `01`–`05` desta pasta (cada ID abaixo aponta para o bloco onde está a justificativa, com páginas). Textos extraídos em `../_texto_extraido/`.

**Como ler.** Organizado nas seis perguntas do pedido. Prioridade: **A** = muda a estrutura ou destrava várias outras; **B** = mecanismo novo de bom retorno; **C** = refinamento ou diagnóstico. «Conexão» diz onde mexer (arquivos conferidos por busca no código); «Teste» diz como saber se funcionou sem forçar o resultado. Nada aqui foi implementado.

**Ressalva.** Alguns PDFs são parciais ou fracos (ver `00_INDICE.md`): Allen (só resenhas), Roemer (resenha de 6 pp.), Domar (sem o ensaio da servidão), Schelling (só cap. 1), North&Thomas (prévia). Onde usei conhecimento prévio, o bloco marca como inferência.

---

## I · Onde podemos estar ERRANDO na estrutura geral

| # | Achado | Fonte | Prio | Conexão e teste |
|---|---|---|---|---|
| E1 | **Excedente é fisiológico, não institucional.** `polity.js` leva ao mercado quem tem «excedente» acima da própria necessidade. Pearson, Sahlins e Gudeman: excedente é o que sobra **depois das reivindicações institucionais** (base, rito, quinhões, dívidas, tributo). Do jeito atual o mercado só nasce da fartura biológica, o que Polanyi rejeita. | S-P1, S-B1, S-A1 (blocos 2, 3) | **A** | Recalcular `surplus` em `polity.js`/`economy.js`; teste: com cultura de grandes ritos/dívidas, o mercado demora a surgir mesmo com fartura. |
| E2 | **Barganha sem poder.** `social.js:1158` usa `np=ua*ub` (Nash simétrico, desacordo = 0). Não há ponto de ameaça nem peso por poder, então exploração só aparece como rótulo, nunca como **estrutura** gerada pela assimetria de saída (Roemer, North, Graeber). | S-R2, S-N6 (blocos 1, 3) | **A** | `propose()` e `pactUtility`: desacordo = melhor alternativa do agente (valor de sair/ficar sozinho); peso = poder relativo. Teste: mesma oferta, agentes com e sem alternativa → termos diferentes. |
| E3 | **Três lógicas morais colapsam numa só.** Graeber: comunismo (sem contas), troca (com contas e saída), hierarquia (precedente vira costume). O simulador roda tudo na barganha de utilidade; não há relação que funcione **sem contas**, nem fluxo unilateral que **vire obrigação**. | S-D1, S-D2, S-A2 (bloco 2) | **A** | Estado `modo` da díade em `social.js`; marcas de crédito só no modo troca. Teste: irmãos e estranhos com mesmo estado → regimes diferentes de contabilidade. |
| E4 | **Nível constitucional é parâmetro de código.** Voto ≥50%, quem decide, 20%/45%/22 min para normas: fixos. Ostrom: o procedimento é ele próprio regra alterável. | S-G2, S-Q6 (blocos 1, 5) | **A** | `polity.js`/`social.js`: guardar quórum/janela como estado do grupo e permitir pacto que o muda. Teste: sensibilidade — o que muda se 45% → 60%? |
| E5 | **Falta custo de transação.** Zero ocorrências no código. Sem ele não se explica a escolha entre dar, trocar, tributar, tomar, contratar (North, Ostrom, Allen). | S-T1, S-T3, S-N8 (blocos 1, 3) | **A** | Custos por ato (medir, negociar, vigiar, executar) em `economy.js`/`social.js`. Teste: elevar custo de medir → contratos por peça cedem a tempo/parte. |
| E6 | **Sem crenças nem modelos mentais sociais.** Agentes leem `trust`/reputação direto do estado. North: modelos subjetivos errados que não convergem. | S-N7 (bloco 3) | **A** | Módulo `beliefs` por agente (cumprimento esperado, quem trapaceia, qual regra vale). Teste: crença errada persistente gera conflito sem mudar o estado real. |
| E7 | **Sem internalização nem horizonte temporal.** Conformidade = reputação × ganho. Sem culpa/vergonha, sem taxa de desconto por agente (~4 menções a horizonte). | S-N1, S-O3 (bloco 1) | **A** | `a.weights[norma]` e `a.discount` no genoma; teste: norma com peso interno sobrevive a vigilância zero. |
| E8 | **Norma emerge por contagem de prática**, não por balanço custo/benefício de internalizar uma externalidade (Demsetz, Opp). | S-N2 (bloco 1) | B | Substituir/complementar a contagem em `social.js`; teste: externalidade pesada → norma mais cedo. |
| E9 | **Excedente populacional, regime de trabalho e coerção** surgem por rótulo, não por decisão do detentor do ativo (Lagerlöf, Domar). | S-L1, S-Dm1 (bloco 4) | B | Ver III-1. |

---

## II · Endogeneizar o que hoje é «dado»

| # | Hoje dado | Proposta | Fonte | Prio |
|---|---|---|---|---|
| N1 | Limiares de norma (20/45/22 min) | Estado do grupo, alterável por pacto; varredura de sensibilidade | S-G2, S-Q6 | A |
| N2 | Procedimento de decisão (voto, competências) | Regra constitucional escolhida/alterada; três níveis (operacional, coletivo, constitucional) | S-G2 | A |
| N3 | Custo de monitorar (igual para toda regra) | Depende de visibilidade, proximidade, nº de interessados; a regra que sobrevive é a barata de vigiar | S-O1 | B |
| N4 | Valor/preço (`V` único por bem) | Equivalências por agente (comensuração) e acordos de equivalência | S-B3, S-T2 | B |
| N5 | Moeda por aceitação | + **unidade de conta** em que multas, sangue e tributo são denominados; imposto→demanda do bem (via chartalista) | S-D3, S-V1 | B |
| N6 | Fronteira casa/grupo × mercado | Determinada por custos relativos de contratar × fazer | S-T3 | B |
| N7 | Posição de classe (rótulo por evidência) | Escolha de regime pelo detentor do ativo; ponto de ameaça | S-L1, S-R2 | A |
| N8 | Nível de esforço (gene) | Padrão de vida costumeiro + razão consumidores/trabalhadores | S-A1 | B |
| N9 | Pactos «puxados» por oportunidade | Custo de organizar coalizão (carona) | S-H3 | B |
| N10 | Base de reprodução (semente, rito, saber) inexistente como categoria | Compromisso prioritário antes do «excedente» | S-B1 | A |

---

## III · Modos de produção, relações de produção, regimes alocativos

1. **Regime de trabalho pela elite** (S-L1/L2/L3, bloco 4) · **A**. Detentor de terra/gruta/fundo compara renda sob igualitário × coerção (guarda + captura) × contrato livre; escolhe e muda com densidade, produtividade e custo de guarda (cresce com a diversidade de tarefas). Esperado: janela intermediária de escravidão/servidão que some com diversificação. Teste: varredura densidade × produtividade.
2. **Restrição de saída e escassez institucional de terra** (S-Dm1/Dm2) · B. Normas de residência, registro de lotes, punição à fuga, cercamento como meio de elevar o custo de saída.
3. **Servidão por dívida** (S-D4/D5) · **A**. Garantia (pessoa/lote), juros em trabalho, ameaça de êxodo; a elite escolhe prender ou perdoar/proteger (preserva soldados e camponeses). Jubileu como norma emergente sob limiar de endividamento.
4. **Reinvestimento e capital** (S-W2) · B. Dono decide consumir, entesourar, ampliar ou contratar; sem isso capital = riqueza.
5. **Exército de reserva emergente** (S-W3, S-N6) · B. Pagamento cai quando há muitos sem saída.
6. **Regimes de acesso a recurso comum** (S-O2) · **A**. Rodízio, quota, temporada, limite de tecnologia, leilão, fronteira de usuários, como **cláusulas generalizáveis** e escolha por variabilidade/armazenamento. Hoje só há «não usar/permitir uso» e fundos.
7. **Quinhão por papel** (S-P2) · B. Parcela fixa do monte de colheita a vigia, artífice, oficiante (aldeia indiana, Polanyi), por costume, não por barganha.
8. **Lugar neutro de troca** (S-P3) · B. Porto/mercado semanal com paz territorial, multa por difamar mercadoria, comércio mudo sob estranhamento alto.
9. **Preços administrados e racionamento** (S-P4/S-T2) · B. Preço fixo para básicos, ração em crise com prioridade (doentes, gestantes), reputação a quem quebra.
10. **Regime sem centro** (S-P5) · C. Distinguir equilíbrio de balanças (jemaa berbere) de fracasso de organização; medir resiliência pós-choque.
11. **Big-man e intensificação política** (S-A4) · B. Posição emergente de quem mobiliza e distribui; seguidores trabalham acima do padrão; custo = generosidade obrigatória.
12. **Fissão × centralização** (S-A5) · B. Retenção de população por liderança, aliança e normas de residência.
13. **Aglomeração e polarização regional** (S-M1–M4) · B. Retornos crescentes locais, migração seletiva, índice de polarização, política equalizadora emergente.
14. **Escolha de proteção por custo relativo** (S-H1) · B. Tolerar saque, pagar tributo, escoltar ou destruir o saqueador, conforme volume de comércio e tecnologia.
15. **Privilégio herdado e captura** (S-H2) · B. Direitos de passagem/pesca que viram renda do decisor e bloqueiam reformas (Mesta).
16. **Pagamento a oficiantes e produção invisibilizada** (S-V2) · C. Quem produz × quem exibe/distribui e leva o prestígio; ligar a normas de gênero.

---

## IV · Comportamento dos agentes e funcionamento das regras sociais

- **Internalização** (S-N1) · **A**: peso interno por norma, distinto da expectativa de sanção; culpa/vergonha como custo.
- **Conformidade condicional** (S-O4) · **A**: P(cumprir) cresce com a taxa observada de cumprimento e a crença no benefício coletivo; gera a bifurcação quase-voluntária (Levi).
- **Conflito de normas por utilidade** (S-N3) · B.
- **Monitoramento como subproduto** e recompensas privadas pela denúncia (S-O5) · B.
- **Proporcionalidade/congruência** como critério de legitimidade (S-O6) · B: contribuição proporcional ao benefício; desproporção reduz adesão e eleva fuga.
- **Interpretação ambígua de regra** (S-G3) · C: litígio como evento; culturas distantes leem cláusulas de modo diferente.
- **Catraca do costume** (S-D2) · **A**: fluxo unilateral repetido cria expectativa/obrigação e deferência.
- **Generosidade em crise** (S-A3) · B: expansão inicial, contração depois (Tikopia); roubo ×5; esconder alimento.
- **Reciprocidade por distância** (S-A2) · **A**: generalizada/balanceada/negativa conforme laços, estranhamento e necessidade.
- **Jogo de dádivas competitivo** (S-D7) · C: retribuir um pouco além, nunca além do possível; humilhação por excesso.
- **Função cerimonial de adornos** (S-V1) · B: conchas/contas exigidas em compensação de sangue, uniões e pactos de paz.
- **Falhas e fragilidade** (S-O9) · C: entrada de usuários sem laços locais, apoio externo a um lado, regra imposta de fora.

---

## V · Expectativa, aprendizado, comportamento coletivo, teoria dos jogos

- **Crenças e modelos mentais** (S-N7) · **A** — ver E6; inclui ideologia como crença que justifica a posição.
- **Taxa de desconto/horizonte** (S-O3) · **A** — enraizamento, laços, filhos, opções externas, cultura que censura imediatismo.
- **Vieses de escolha de regra** (S-O7) · B — aversão à perda, recência, custo de transformar, repertório familiar; reforma depois de crise.
- **Imitação de estratégias de sucesso** (S-Q3) · **A** — aprendizado social com viés de proximidade/prestígio e erro; gera frequências endógenas de tipos.
- **Tipos comportamentais** (S-Q1) · **A** — egoísta, recíproco condicional, punidor custoso; punição **coordenada** reduz custo individual (Bowles & Gintis).
- **Limiares individuais** (S-C1) · B — Granovetter; distribuição de limiares como cultura/gene; curvas de limiar como medida.
- **Escolha de parceiros e coevolução rede×estratégia** (S-Q2, S-Q4) · B — reputação, complementaridade, posição de ponte; métricas de rede.
- **Confiança limitada em crenças/cultura** (S-Q5) · C — polarização e grupos de opinião.
- **Pontos de virada** (S-C3) · C; **segregação por preferência fraca** (S-C2) · C; **critério de avaliação explícito** (S-C4) · C.
- **Jogos novos a explorar**: dilema de muitos (N-pessoas) com custo de transição; **jogo de retirada** (Roemer) para exploração; **jogo de fuga** do dominado (êxodo × coerção, Lagerlöf/Graeber); **jogo de entrada** em recurso comum com monitoramento por subproduto; **dádiva competitiva** (desafio e réplica); **negociação com ponto de ameaça** (barganha assimétrica de Nash/Rubinstein). Nenhum existe hoje como jogo nomeado em `social.js`.

---

## VI · Generalizar lógicas existentes e melhorar a gramática de obrigações

1. **Gramática de regras em sete tipos** (S-G1) · **A**. Fronteira, posição, escopo, escolha, agregação, informação, recompensa. Hoje pactos têm cláusulas (`verb`, `res`, `frac`, `cond`, `window`), mas não essas dimensões; propor que **toda cláusula e norma** declare cada uma delas (com padrão). Ganho: pactos e normas deixam de ser mundos separados; comparar regimes vira consulta.
2. **Cláusula `quinhão(papel,fração)`** (S-P2) e **cláusula `rodízio(turno,lote|tempo)`/`quota`/`temporada`** (S-O2), generalizando `allow-use`/`not-use`.
3. **Cláusula `denominada(bem|unidade)`** para multas, sangue, tributo (S-D3): unidade de conta emergente.
4. **Cláusula de garantia** (pessoa/lote/ferramenta) e **juros em trabalho** (S-D4): unifica dívida de sangue, de festa e servidão.
5. **Cláusula de equivalência administrada** (S-T2/P4): preço combinado por prazo, racionamento, prioridade.
6. **Cláusula de rito/retribuição competitiva** (S-D7), ligada a `claims.js`.
7. **Aninhamento e subsidiariedade** (S-O8): grupo-de-grupos reconhece e delega; reconhecimento externo.
8. **Modo da relação** (S-D1) como metadado de toda obrigação: comunista/troca/hierárquica.
9. **Indicadores** (S-G4, S-R1, S-C2, S-M3): equidade fiscal, accountability, sustentabilidade, exploração por retirada, segregação, polarização.

---

## VII · Ordem sugerida (dependências)

1. **Base estrutural** (destrava o resto): E2 (ponto de ameaça), E7/S-N1/S-O3 (internalização e desconto), E5 (custos de transação), S-G1 (gramática de sete tipos).
2. **Regimes alocativos e de produção**: S-O2 (acesso a comuns), S-L1 (regime de trabalho), S-P2/P3/P4 (quinhão, neutro, administrado), E1 (excedente institucional).
3. **Dívida e moeda**: S-D1/D2 (modos e catraca), S-D3 (unidade de conta, imposto→moeda), S-D4/D5 (servidão, jubileu).
4. **Aprendizado e jogos**: S-N7 (crenças), S-Q3 (imitação), S-Q1 (punidor), S-C1 (limiares), S-Q2 (parceiros).
5. **Diagnóstico**: S-R1 (retirada), S-M3, S-C2, S-G4, varreduras de sensibilidade (S-Q6).

**Conflitos prováveis com o que existe:** E2 altera todos os termos de pacto (rodar a bateria de contabilidade de novo); E7 mexe no genoma (`genome.js`, meu); E1 muda quando o mercado surge (pode atrasar a economia inicial: recalibrar). Recomendo que **E2 e S-G1** sejam combinados com Codex/Claude antes, por tocarem `social.js`, que é compartilhado.
