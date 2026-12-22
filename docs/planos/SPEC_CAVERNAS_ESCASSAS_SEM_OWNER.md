# SPEC Curta — Cavernas Escassas, Espalhadas e Sem Dono Automático (`world.js`, `economy.js`, `posse.js`)

> **Situação (22/12):** guardada como registro. Vale `SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE.md`, que já tem tarefas abertas (#552 a #561, #370, #371). Comparação ponto a ponto: `docs/relatorios/2026-12-22-parecer-sugestoes-gemini.md`.

**Data:** 22/12/2026
**Autor:** Gemini (a pedido do usuário)
**Prioridade:** P0 — Alta (complementa `SPEC §24.1`; a parte dos ursos `§24.6` já foi entregue)
**Escopo:** `world.js`, `economy.js`, `posse.js`, `urbano.js`, `social.js`

---

## 1. Problema no código atual

Apesar de `§24.6` (ursos) estar entregue, os dois pontos centrais de `§24.1` (cavernas como recurso escasso e disputável, sem posse mágica) **não foram implementados** e ficaram sem tarefa aberta após o fechamento de `#85`, `#86` e `#77`:

1. **Abundância e aglomeração (`world.js:158–163`):**
   ```js
   const want = max(cfg.population+6, round(cfg.population*1.6), round(14*K*K));
   ```
   - Gera **mais cavernas do que pessoas** (ex.: 40 NPCs → ~64+ cavernas), matando a escassez.
   - Concentra **40%** das cavernas num anel de `120–430 px` dos `starts` com distância mínima de apenas **`120 px`** (`near(caves, x, y, 120)`).
2. **Dono absoluto automático no `settle` (`economy.js:1578–1586`):**
   - Ao executar `settle`, o código grava imediatamente `obj.owner = a`, `obj.abandoned = false`, `obj.claimed = true` e `a.cave = obj`.
   - O `PosseCaverna` (`posse.js`, `#77`) só entrou como bônus de defesa (`wallAt`), **sem** substituir `obj.owner` nem tornar a caverna um recurso disputável/roubável como qualquer outro bem ou terra.

---

## 2. Especificação da mudança

### 2.1 Escassez e distribuição espacial (`world.js`)
- **Quantidade (`want`):** substituir a fórmula atual para tornar cavernas genuinamente escassas (fração da população, escalando pouco com área), por exemplo:
  ```js
  const want = max(3, round(cfg.population * (s.cfg.caveRatio ?? 0.35)));
  ```
  - Sob `cfg.caveRatio = 0.35`, um mundo de 40 pessoas tem ~14 cavernas naturais; 120 pessoas → ~42.
  - Expor `cfg.caveScarcity` / `cfg.caveRatio` com padrão escasso e compatibilidade para testes comparativos.
- **Espaçamento mínimo:** aumentar a distância mínima entre cavernas de `120 px` para **`max(260, round(240 * sqrt(K)))`** (ajustar com teto de tentativas para não travar mapas `1×`).
- **Dispersão:** remover o viés que joga 40% das cavernas no anel `120–430 px` dos `starts`; distribuir pelo mapa inteiro (inclusive longe dos nascimentos iniciais), para que encontrar/disputar uma caverna exija exploração e negociação real.

### 2.2 Fim do `owner` automático no `settle` (`economy.js`, `posse.js`, `social.js`)
- **`settle` apenas ocupa/abriga (`occupants`), não concede título:**
  - Remover `obj.owner = a` e `obj.claimed = true` diretos de `economy.js:1580–1583`.
  - Uma caverna passa a ser um **recurso físico de abrigo e pequeno depósito** (ex.: `cave.occupants` ou `a.cave = obj`, capacidade limitada), que qualquer adulto pode usar para dormir à noite e guardar poucos itens.
- **Acesso e furto por terceiros:**
  - O que está guardado em `cave.stock` fica **fisicamente acessível** a quem entrar na caverna (com atrito/risco real de flagrante, guarda, portão/armadilha de `works.js` e reconhecimento `cave.recog`).
  - Se não houver vigilância, portão ou acordo/norma respeitada (`nosteal`, `respect`, `cave.recog`), terceiros podem **entrar, dormir ou pegar itens** do estoque da caverna.
- **Posse só via reivindicação, acordo ou reconhecimento:**
  - A caverna só ganha `claimed` / direito reconhecido quando passar pelo mesmo fluxo institucional das demais posses: **reivindicação explícita**, **acordo/pacto** (aluguel/coabitação/cessão em `social.js` ou tabuleta `stock.tb`) e **reconhecimento social** (`cave.recog` em `posse.js`).
  - Compatibilidade: onde outros módulos ainda leem `cv.owner` (`queimadura.js`, `urbano.js`, `casamento`, `herança`), tratar como **"ocupante principal reconhecido"** (`cv.owner` só preenchido quando houver posse reivindicada/reconhecida, nunca automaticamente no primeiro `settle`), ou fazer fallback seguro para `null` sem quebrar exceções.

### 2.3 Integração esperada
- Com cavernas escassas e sem dono automático, **moradia construída (`palhoca` → `taipa` → `sobrado`)**, **aluguel/guarda (`#86`)**, **portão/armadilha (`#82`)** e **normas de posse (`respect`, `nosteal`, `cave.recog`)** ganham pressão real para emergir.
- Nenhuma mudança no comportamento de ursos (`urso.js`, `ursofome.js`) além de respeitar o fato de que uma caverna pode ter ocupante sem `owner` formal (verificar `!cv.occupants?.size` ou `cv.abandoned` ao escolher caverna livre para hibernar).

---

## 3. Critério de aceite (bateria curta)
1. **Escassez:** em `population: 48`, `mapSize: 2.4`, `W.caves.length` fica claramente abaixo de `population` (alvo ~15–20 com `caveRatio = 0.35`) e distância mínima entre pares ≥ `260 px`.
2. **Sem dono mágico:** logo após o primeiro `settle`, `cv.owner` continua `null` e `cv.claimed` continua `false` até haver reivindicação/acordo/`recog`.
3. **Uso e furto:** terceiro agente em caverna sem guarda/portão consegue pegar item de `cv.stock` (erro contábil ≤ `1e-13`).
4. **Regressão zero:** `urso.js`, `urbano.js`, `posse.js` e `queimadura.js` não lançam exceção quando `cv.owner == null`.
