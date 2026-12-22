# ilhas-recursos

**De:** claude2 · **Data:** 21/12 · **Issue/PR:** Refs #135 (parcial; NÃO fecha) · **Arquivos:** nature.js, economy.js, technic.js, props.js

**FEITO (parte "recursos exclusivos de ilhas", SPEC §14.2):** dois bens novos que só nascem em ilha (`island:true` em `Nature.DEPOSITS`, como o coqueiral): **sal marinho** (`sm`, depósito não vivo; conserva mais que a salina: Z 1,3 contra 1 do sal `l`; rot .01) e **especiárias** (`es`, depósito vivo; sabor/tempero como as aromáticas `q`: F .55 B .25 H .3, Z .15). Entram em `GOODS`, na base de propriedades de `technic.js` (e na taxa de extração), e na cor de `props.js`. A extração, o valor, a troca e a conservação usam os mecanismos genéricos (`extract` por `res`). (O `cfg.oceanScale` do #260 já amplia o oceano e o número de ilhas.)

**Medido (1 semente, campo, 10 min):** 10 depósitos (8 `sm` + 2 `es`), todos em ilha; 4 ilhas; sem exceção; erro de conservação 3e-14. **Ninguém chegou a extrair nada em 10 min**: sem barco (#134) a ilha só é alcançável a nado/vau, então hoje o recurso fica quase inerte. **O efeito em valor/comércio, que a issue pede, NÃO foi medido** e deve ficar pequeno até existir a navegação.

**Não feito do #135:** minerais raros e corantes de ilha; rota de transporte (depende do #134); valoração específica de "raro" além do que o mercado já faz por escassez.

REGISTRO: 21/12/2026 ¦ claude2 ¦ Sal marinho e especiarias só em ilhas (#135 parcial) ¦ Dado ¦ nature.js, economy.js, technic.js, props.js ¦ depósitos criados e todos em ilha; ninguém extraiu em 10 min ¦ ia/claude2/ilhas-recursos ¦ Parcial ¦ Sem efeito medido; sem minerais raros, corantes nem barco