/* resina.js — Resina de árvore e a operação calafetar (SPEC Sobrevivência S9, #320, parcial).
   Ao derrubar/cortar uma árvore de madeira (economy.js gather, r='w'), sai um pouco de resina (rs): .035 por unidade de madeira, o dobro em floresta/taiga/selva
   (árvores resinosas). Entra por E.produce (conservação normal). technic.js ganha a operação `calafetar`: peça de madeira, trançado ou recipiente + resina →
   peça "calafetada" (impermeável: waterproof, durabilidade +.15, menos umidade). Para a canoa grande e o balde da SPEC, a peça calafetada pode servir de material
   pelo mecanismo normal da gramática; nenhum efeito especial em canoa foi ligado. cfg.resina=0 desliga a coleta. s.tot.resinaProduzida. */
const Resina = (() => {
  'use strict';
  const T = s => s.tot ??= {};
  function collect(s, a, obj, got) {
    if (s.cfg.resina === 0 || !(got > 0)) return;
    const bio = obj?.biome || obj?.bio || '';
    const k = ['floresta', 'taiga', 'selva'].includes(bio) ? 2 : 1;
    const x = s.econ.produce(s, a, 'rs', .035 * k * got);
    T(s).resinaProduzida = (T(s).resinaProduzida || 0) + x;
  }
  const summary = s => ({ resina: +((s.tot || {}).resinaProduzida || 0).toFixed(3) });
  return { collect, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Resina', ordem: 100, mod: Resina });