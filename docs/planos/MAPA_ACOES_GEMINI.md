# Mapa de Ações dos NPCs e Ocorrências (Só-Leitura)

*Registrado por Gemini em 18/12/2026 com base em `economy.js`, `technic.js`, `social.js`, `analysis.js`, `FREQUENCIAS.md`, `frequencias-longas.jsonl`, `ensaio-133-gemini.jsonl` e `COLABORACAO.md`.*

## 1. Módulos registrados (`economy.js:75`)
`Climate`, `Agro`, `Health`, `Cuisine`, `Works`, `Claims`, `Lands`, `Planning`, `Registro`, `Estado`, `Exercito`, `Fogueiras`, `Agua`, `Cavalaria`, `Ferraria`, `Genome`, `Regras`, `Oficios`, `Conselhos` (além dos núcleos `Economy`, `Social`, `Life`, `Polity`, `Technic`, `Estratos`, `Lang`, `Nature`, `Art`).

## 2. Ações de tarefa (`kind`) por domínio

| Domínio | Módulo(s) | Ações (`kind`) |
| --- | --- | --- |
| Economia e sobrevivência | `economy.js` | `pause`, `gather`, `mine`, `harvest`, `plant`, `slaughter`, `hunt`, `tame`, `craft`, `fence`, `upgrade`, `fund`, `redeem`, `raid`, `guard`, `shells`, `leaves`, `ritual`, `burnoffer`, `build`, `extinguish`, `burn`, `settle`, `clear`, `court` (flag `cfg.court=1`, desligada) |
| Técnica, cozinha e fogo | `technic.js`, `cuisine.js`, `fogueiras.js` | `extract`, `process`, `tinker`, `install`, `collect`, `repair`, `plantTree`, `cook`, `setpot`, `stove`, `buildfire`, `feedfire`, `relight` |
| Agro, água, fauna e ferraria | `agro.js`, `agua.js`, `cavalaria.js`, `ferraria.js`, `oficios.js` | `plant`, `harvest`, `fertilize`, `compost`, `digwell`, `tendwell`, `digditch`, `cleanditch`, `trainhorse`, `fletch`, `buildsmithy`, `smelt`, `forge`, `tendsmithy`, `digore`, `foundfund`, `mendbridge` |
| Obras, terras e registro | `works.js`, `claims.js`, `lands.js`, `planejamento.js`, `registro.js` | `construct`, `found`, `contribute`, `rite`, `claimself`, `claimgroup`, `plantflag`, `flagrite`, `pullflag`, `claimland`, `landrule`, `fenceland`, `placebox`, `commonize`, `plan`, `monument`, `buildarchive`, `archive` |
| Política, guerra e estado | `polity.js`, `social.js`, `exercito.js`, `estado.js`, `conselhos.js`, `estratos.js` | `feast`, `attend`, `repay`, `redistribute`, `compensate`, `market`, `pave`, `migrate`, `assault`, `muster`, `march`, `guard` (sede), `capture`, `organize` |
| Saúde e mobilidade | `health.js`, `genome.js` | `treat`, `rest`, `roam` |

- **Operações técnicas (`Technic.OPS`):** `secar`, `assar`, `cozer`, `carbonizar`, `fundir`, `lascar`, `moldar`, `trancar`, `encabar`, `salgar`, `fermentar`, `moer`, `enfeitar`, `amarrar`, `cozinhar`, `temperar`, `panificar`, `polir`, `revestir`, `costurar`.
- **Dispositivos (`Technic.DEVICES`):** `armadilha`, `jiqui`, `cerco de pesca`, `forno`, `celeiro`, `canal`, `moquem`, `forja`, `altoforno`.
- **Obras (`works.js`):** `construct` (`panela`, `fornalha`, `decantador`, `poco`, `carroca`, `escavacao`), `found` (`muro`, `ponte`, `templo`).
- **Organização (`estratos.js`):** `organize` (`guarda paga`, `servidão`, `trabalho assalariado`).

## 3. Encontros, controle de gênero, normas e 36 pactos

- **`encounter` (`social.js`):** `barter`, `mating`, `gossip`, `Lang.meet`, `Life.influence`, `boycott`, `estrangement`, proposta de pacto e proposta de grupo.
- **Controle de gênero, união e reprodução:**
  - Pactos: `union` (exclusividade mútua + cuidado opcional), `pledge` (`exclusive` por `care`), `custody` (`exclusive` por `protect`) (`social.js:1193-1199`).
  - Normas: `exclusive` (*"Quem está unido não se deita com outros"*), `endogamy` (*"Não se unir a gente de fora do grupo"*), `care` (`social.js:356-358`).
  - Monitoramento/ciúme assimétrico por sexo (`social.js:943-969`, `:2392-2399`): `exF`, `exM`, `gF`, `gM`, `unions`.
  - Flags de laboratório desligadas por padrão: `coSleep` e `court` (`cfg.court=1`).
- **36 tipos de pacto (`analysis.js:574`):** `aid`, `share`, `recognize`, `access`, `exclude`, `guard`, `fund`, `commons`, `third`, `inform`, `boycott`, `lend`, `union`, `pledge`, `custody`, `cofound`, `nosteal`, `defense`, `guardian`, `hit`, `revenge`, `fundpeace`, `replant`, `fishtruce`, `expedition`, `surrender`, `truce`, `gathering`, `nofire`, `peace`, `tribute`, `exchange`, `territory`, `alliance`, `vassal`, `admission`.
- **Outras normas (`social.js:341-380+`):** `aid`, `give`, `deposit`, `guard`, `tribute`, `rent`, `respect`, `boycott`, `report`, `honor`, `build`, `ritual`, `burn`, `nofire`, `peace`, `fine`, `quota`, `wergeld`, `secret`, `feast`, `market`, `repay`, `avenge`, `defend`, `noassault`, `nosteal`, `nooutgroupraid`, `nooutgroupassault`, `executeRulebreaker`, `guardExecuteRulebreaker`, `fightOutsiders`, `guardFightOutsiders`, `raidOutsiders`, `specialistRaidOutsiders`, `raidRulebreakers`, `pactAid`.

## 4. O que nunca acontece (0) ou é muito raro nos logs medidos

| Item | Ocorrências | Fonte / janela |
| --- | --- | --- |
| `compensate`, `redistribute` | 0 opções, 0 execuções | `FREQUENCIAS.md` (12 vales × 60 min) |
| `retirar do fundo`, `slaughter` | 0 execuções (`slaughter`: 0 opções) | `FREQUENCIAS.md` (12 vales × 60 min) |
| `collect`, `repair` | 0 execuções (`repair`: 0 também em 100 min) | `FREQUENCIAS.md` + `frequencias-longas.jsonl` (3 × 100 min) |
| `install` | 0 execuções em 851 opções (2 em 100 min) | `FREQUENCIAS.md` + `frequencias-longas.jsonl` |
| `burn` (incêndio criminoso) | 0 execuções (opções em 10 vales) | `FREQUENCIAS.md` (12 vales × 60 min) |
| Pactos `vassal`, `custody`, `fund`, `commons`, `third` | 0 inícios em 60 e 100 min | `FREQUENCIAS.md` + `frequencias-longas.jsonl` |
| `pocos` (antes de `#153`/`#157`) | 0/8 corridas (depois: 0–2 por mundo) | `ensaio-133-gemini.jsonl` / `#157` |
| `cavDomados` (antes de `#156`) | 0/8 corridas (depois: 0–1 montados) | `ensaio-133-gemini.jsonl` / `#156` |
| `carroca` (`cr`) | 0 em todas as corridas | `COLABORACAO.md` (`#156`, `#169`) |
| `celeiro` | 0 em 6 mundos × 60 min | `COLABORACAO.md` (`#159`) |
| `debtBonds`, `jubilees` | 0 em 3 mundos × 80 min | `COLABORACAO.md` (`#156`) |
| `court` (lab) | 0–1 vez em 4 mundos × 240 min | `COLABORACAO.md` (`#162`) |

- **Raros em 12 vales × 60 min:** `war` (1 vale), `capture` (1 vale, 1 min de entrega forçada), `settle` (1 vale), `extinguish` (2 vales, 3 execuções, 0 positivas), `exchange` (1 pacto), `tribute`/`territory`/`guard` (2 cada), `lend`/`boycott` (3 cada).
- **`assar`:** 0–2/corrida antes do `#155`; 43–64/corrida após `mealCook`.
- **Não medidos separadamente em `FREQUENCIAS.md`:** ações individuais de `exercito.js`, `registro.js`, `planejamento.js`, `oficios.js`, `claims.js` e `lands.js` (precisam de contador dedicado ou bateria própria para confirmar se são zero).

## 5. Gargalos estruturais identificados
1. Fundos vazios: nenhum fundo construído chegou a `>= 0.2` de comida em 454 fundo-minutos (`redistribute`, `retirar do fundo`, `fund`).
2. Utilidade/oportunidade: `install` (851 opções, 0 feitas em 60 min) e `court` (`courtW=1.5` perde para deslocamento).
3. Pré-condições de código: `carroca` (`cr`) fora de `RECIPES`; `procKeep` (`technic.js:410`) só cobre `r.ins.length===1` (exclui `salgar`).
4. Escassez a montante: cavalos selvagens acabam antes da domesticação formar rebanho (`#169`), bloqueando `montaria` e `carroça`.
5. Contabilidade de `trade`: `social.js` lança `got+back` no escambo e `polity.js` lança só `paid` no ensino pago, mas `conselhos.js` divide o canal inteiro por 2 (`#168`).
