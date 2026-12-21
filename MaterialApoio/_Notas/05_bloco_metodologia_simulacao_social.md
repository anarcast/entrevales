# Bloco 5 · Metodologia, comportamento coletivo e redes
(Schelling, *Micromotives and Macrobehavior*, só cap. 1 · Squazzoni, Jager e Edmonds (2013), «Social Simulation in the Social Sciences» · Opp (1979) e Ostrom → Bloco 1)

Claude 2 · 17/12/2026. Textos em `_texto_extraido/03_*` e `08_*`.

**Cobertura honesta:** Schelling: só o cap. 1 (o arquivo é um trecho; segregação e pontos de virada **não** estão nele; abaixo, o que sei do restante do livro vem marcado como inferência). Squazzoni et al.: visão geral, heterogeneidade, tipos de comportamento e construção de redes; não li os apêndices metodológicos.

---

## 1. Schelling, cap. 1

- **Comportamento contingente**: cada um decide em função do que outros fazem; o resultado agregado **não é soma** de decisões independentes e **não se deduz** das intenções.
- **Avaliar o agregado**: o ranger e o naturalista veem a mesma floresta com critérios diferentes; o analista precisa **explicitar o critério** com que julga o padrão emergente (eficiência, equidade, estabilidade).
- (Inferência, restante do livro) **Segregação por limiar** (preferências leves por vizinhança geram separação forte); **pontos de virada** (tipping) em adoção; **dilema de muitos** (N-pessoas) e **ações coletivas com custos de transição**; **precompromisso**.

**Onde toca o simulador**
- O simulador já tem **comportamento contingente** (reputação, normas por prática). O que falta é um **instrumento sistemático** de leitura: «curvas de limiar» de cada comportamento (quem faz X em função da fração que faz X). Hoje conhecemos apenas o **estado** (normas emergidas) e a contagem de prática.
- **Segregação/agrupamento**: distribuição espacial por cultura/grupo já existe (estranhamento); **faltam métricas de segregação** (índice de dissimilaridade/vizinhança) e **experimento de Schelling**: preferências fracas por semelhança geram separação forte?

**Sugestões**
- S-C1 **Curva de limiar por comportamento** (como medida e como regra): cada agente tem **limiar individual** (Granovetter) para aderir a uma prática, função da fração observada no seu círculo; distribuição de limiares é gene/cultura.
- S-C2 **Índices de segregação e de agrupamento** na análise (por cultura, por grupo, por posição), e experimento de **preferência fraca**.
- S-C3 **Pontos de virada** como alerta: detectar fase em que pequena mudança de parâmetro muda o regime (taxa de cumprimento, número de mercados).
- S-C4 **Critério de avaliação explícito** no relatório (eficiência, equidade, estabilidade, legitimidade), seguindo o aviso do ranger×naturalista.

---

## 2. Squazzoni, Jager e Edmonds (2013)

**O que o texto diz**
- **Heterogeneidade** e **nível meso (redes)** são o que a simulação social adiciona à teoria; vínculos **micro↔macro** em duas vias (o agregado retroage sobre indivíduos).
- **Tipos de comportamento** (Bowles e Gintis): **egoístas**, **altruístas/recíprocos fortes**, **punidores custosos**; a cooperação sustenta-se com punidores que pagam custo por punir (e **punição coordenada** reduz o custo individual).
- **Limiares** (Granovetter), **dinâmica de opinião** de **confiança limitada** (bounded confidence), redes **livres de escala** e de **mundo pequeno**.
- **Redes dinâmicas**: formação por **homofilia** e **complementaridade**, **coevolução** de comportamento e rede, **escolha de parceiros** com reputação (Conte e Paolucci), reputação como informação **transmitida** e **imperfeita**.
- Alertas metodológicos: modelos sem **validação empírica** e sem **análise de sensibilidade** produzem histórias; separar o que é **suposição ancorada** do que é ajustável.

**Onde toca o simulador (conferido)**
- **Heterogeneidade** e reputação/fofoca existem; **tipos de punidores custosos** não: a sanção é aplicada por **guarda pago** ou por **hábitos de agentes** com ganho; **não há decisão individual de punir pagando custo sem retorno direto** (punição forte). Isso influencia fortemente a emergência de normas (Opp, Ostrom, S-O no bloco 1).
- **Rede**: `ties` (laços) cresce por convívio; **homofilia** (cultura/idioma) entra via estranhamento; mas **complementaridade** (escolher parceiro porque ele tem o que falta) e **escolha de parceiros por reputação** são parciais: o parceiro é quem está **perto e disponível**. A **estrutura da rede** (grau, agrupamento, pontes) não é lida nem usada na decisão.
- **Opinião/cultura**: a cultura de seis traços muda por contato, mas sem **confiança limitada** (só influencia quem já é próximo) e sem **polarização**; **adoção de práticas de sucesso por imitação** não existe (só cópia cultural do genoma).
- **Validação**: o simulador tem muitos testes de contabilidade e coerência, mas pouca **análise de sensibilidade sistemática** por parâmetros (limiares de 20%/45%/22 min são **fixos**).

**Sugestões**
- S-Q1 **Punidor custoso como traço** (gene/cultura): paga custo para sancionar, ganha em satisfação/reputação; **tipos** (egoísta, recíproco condicional, punidor) com frequências endógenas por **imitação do sucesso** (S-Q3).
- S-Q2 **Escolha de parceiro** por reputação, complementaridade e posição na rede; **formação ativa** de laços, rompimentos por traição; **coevolução** com cooperação (medida: assortatividade).
- S-Q3 **Imitação de estratégias de sucesso** (aprendizado social): observar quem se deu melhor e copiar práticas (regras de decisão, hábitos de pacto), com viés de proximidade/prestígio e erro.
- S-Q4 **Métricas de rede** (grau, agrupamento, pontes, centralidade) no Analysis, e uso no comportamento (pontes como brokers; quem tem laços diversos tem mais informação).
- S-Q5 **Confiança limitada** na transmissão de crenças/cultura: só influencia quem tem crença suficientemente próxima; gera polarização e grupos de opinião.
- S-Q6 **Varreduras de sensibilidade** dos limiares de normas (20%/45%/22 min) e relatório de quais **resultados são robustos**; ver Ostrom (S-O) para torná-los endógenos.
