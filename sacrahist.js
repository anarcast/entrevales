/* Sacra pelo histórico (R2-6 c, Issue #531; Graeber, Value cap. 3: o objeto guarda as ações que o produziram e passa a parecer
   a origem do valor). Até aqui só eram sacra o que já nascia como bem comum (poço, obra coletiva, casa de tabuletas) e o templo
   exigia fundo. Agora um lugar comum vira sacro pelo que viveu diante de testemunhas:
   - candidatos: fogueiras (s.hearths), túmulos (s.graves) e poços (s.wat.wells);
   - a cada minuto, a menos de 80 px de cada um: oferenda ou rito em curso (burnoffer, ritual, rite, recite, flagrite) soma 1
     por quem faz, obra em comum (contribute, found) soma .2; um morto enterrado ali soma 2 na hora; cada ato vale mais com
     testemunhas (× (1 + .25 × adultos a menos de 150 px, até 4));
   - o histórico decai 0,5% por minuto; ao passar de 8 o lugar vira sacra (kind 'sacra', chave de crença 'sacra:<uid>'), entra em
     Sacra.objects (não se cerca, não se queima sem sanção) e serve de lugar para o templo sem fundo (Works.place, R1-8);
     abaixo de 3 deixa de ser.
   cfg.sacraHist=0 desliga. Medidas: s.tot.sacraHistN (lugares que viraram sacra), sacraHist_<tipo>, sacraHistMax. */
const SacraHist = (() => {
  'use strict';
  const { min, max, abs, hypot } = Math;
  const ON = 8, OFF = 3, R = 80;
  const RITE = new Set(['burnoffer', 'ritual', 'rite', 'recite', 'flagrite']), WORK = new Set(['contribute', 'found']);
  const on = s => s.cfg.sacraHist !== 0;
  const ancestralOn=s=>typeof AncestralFire!=='undefined'&&AncestralFire.on(s);
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const H = s => s.sacraHist ??= { list: new Map(), serial: 0, seenGraves: 0 };
  function cands(s) {
    const out = [];
    for (const h of s.hearths || []) if (!h.dead) out.push({ key: h.uid, x: h.x, y: h.y, type: 'fogueira', hearth:h });
    for (const g of s.graves || []) out.push({ key: 'G' + g.frame + '_' + Math.round(g.x), x: g.x, y: g.y, type: 'tumulo' });
    for (const w of s.wat?.wells || []) if (!w.dead && w.uid) out.push({ key: w.uid, x: w.x, y: w.y, type: 'poco' });
    return out;
  }
  function minute(s) {
    if (!on(s)&&!ancestralOn(s)) return;
    const st = H(s);
    const adults = s.agents.filter(a => !a.dead && a.adult);
    for (const c of cands(s)) {
      if(!on(s)&&c.type!=='fogueira')continue;
      const h=ancestralOn(s)?c.hearth:null;
      const gathering=h?.lit&&h.group!=null&&adults.filter(a=>a.group===h.group&&dist(a,h)<60).length>=2;
      let e = st.list.get(c.key);
      let add = 0;
      for (const a of adults) {
        if (abs(a.x - c.x) > R || dist(a, c) > R || !a.task) continue;
        if (RITE.has(a.task.kind)) add += 1; else if (WORK.has(a.task.kind)) add += .2;
      }
      if (!e && c.type === 'tumulo') add += 2; // o enterro
      if (!e && add <= 0&&!h?.lit) continue;
      if (!e) { e = { key: c.key, type: c.type, x: c.x, y: c.y, h: 0, sacra: false, uid: 'SH' + (st.serial++), kind: 'sacra' }; st.list.set(c.key, e) }
      if(h?.lit&&h.group!=null){
        if(e.ancestralGroup!==h.group){e.ancestralGroup=h.group;e.litMin=0;e.occasions=0;delete e.lastGather}
        e.litMin=(e.litMin||0)+1;
        if(gathering){
          if(e.lastGather==null||s.frame-e.lastGather>120*2)e.occasions=(e.occasions||0)+1;
          e.lastGather=s.frame;add+=.3;
        }
      }
      if (add > 0) {
        let wit = 0; for (const b of adults) if (abs(b.x - c.x) < 150 && dist(b, c) < 150) wit++;
        e.h += add * (1 + .25 * min(4, wit));
      }
      e.h *= .995; e.x = c.x; e.y = c.y; e.seen = s.frame;
      const T = s.tot ??= {}; T.sacraHistMax = max(T.sacraHistMax || 0, +e.h.toFixed(2));
      if (on(s)&&!e.sacra && e.h >= ON) {
        e.sacra = true; tally(s, 'sacraHistN'); tally(s, 'sacraHist_' + c.type);
        s.emit('ritual', null, 'De tanto se oferecer, chorar e trabalhar ali, ' + (c.type === 'fogueira' ? 'a fogueira' : c.type === 'tumulo' ? 'o túmulo' : 'o poço') + ' passou a ser lugar sagrado.', 1, c.x, c.y);
      } else if (e.sacra && e.h < OFF) e.sacra = false;
    }
    // Lugares que sumiram (fogueira apagada de vez, túmulo antigo esquecido) saem da lista.
    for (const [k, e] of st.list) if (s.frame - (e.seen || 0) > 120 * 5) st.list.delete(k);
  }
  const objects = s => on(s) && s.sacraHist ? [...s.sacraHist.list.values()].filter(e => e.sacra) : [];
  // O lugar sagrado mais forte a menos de r de p (para o templo sem fundo).
  function near(s, p, r = 400) {
    let best = null; for (const e of objects(s)) if (dist(e, p) < r && (!best || e.h > best.h)) best = e;
    return best;
  }
  function summary(s) { const t = s.tot || {}; return { sacras: t.sacraHistN || 0, maior: t.sacraHistMax || 0 } }
  function ancestralReady(s,h){const e=s.sacraHist?.list.get(h.uid);return !!e&&e.ancestralGroup===h.group&&e.litMin>=8&&e.occasions>=2&&e.h>=ON}
  return { minute, objects, near, summary, ancestralReady };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'SacraHist', ordem: 110, mod: SacraHist });
