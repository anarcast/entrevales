/* hereditarias.js — Doenças que passam de pais para filhos, e o que as pessoas fazem com quem as tem.
   HERANÇA: cada pessoa tem, para cada doença, 0, 1 ou 2 cópias do traço; o filho recebe uma da mãe e uma do pai, sorteada entre as
     duas de cada um. 'anemia de família' é recessiva (só adoece com 2 cópias; com 1 carrega sem saber); 'juntas frouxas' é dominante.
     Quem não tem pais conhecidos (fundadores, forasteiros) sorteia pela frequência inicial. O sorteio tem semente própria por pessoa,
     fora de s.rng: não depende da ordem em que alguém pergunta.
   EFEITO: rende menos e gasta mais energia. Não tem cura e não é contagiosa (por isso não fica em health.js nem em a.ills).
   NORMAS (nenhuma nasce em vigor; cada uma tem a contrária e só se difunde pela prática):
     amparar quem tem / não amparar · matar os próprios filhos que têm / não os agredir · recusar acordos com quem tem / aceitá-los.
   Qualquer cláusula de conduta pode mirar quem tem (tgt {type:'heredit'}; of:'kids' = só os próprios filhos), e as regras podem usar as
   condições 'Tenho doença hereditária' e 'Tenho filho com doença hereditária'.
   cfg.hereditarias=0 desliga; cfg.hereditariasFreq multiplica a frequência inicial (padrão 1). Medida: Heredit.summary(s). */
var Heredit = (() => {
  'use strict';
  const { min, max, hypot } = Math, FPM = 120;
  const DIS = {
    sangue: { name: 'anemia de família', dom: false, freq: .15, drain: .9, work: .75 },
    juntas: { name: 'juntas frouxas', dom: true, freq: .03, drain: .3, work: .85 }
  };
  const KINDS = new Set(['amparar']);
  const RULES = {
    ampararHeredit: 'Levar comida a quem tem doença de família',
    negarAmparoHeredit: 'Não dar comida a quem tem doença de família',
    matarFilhoHeredit: 'Matar os próprios filhos que têm doença de família',
    pouparFilhoHeredit: 'Não agredir os próprios filhos que têm doença de família',
    boicotarHeredit: 'Recusar acordos com quem tem doença de família',
    aceitarHeredit: 'Aceitar acordos com quem tem doença de família'
  };
  const CLAUSES = {
    ampararHeredit: { verb: 'do', act: 'amparar', tgt: { type: 'heredit' }, cond: { type: 'always' } },
    negarAmparoHeredit: { verb: 'not', act: 'amparar', tgt: { type: 'heredit' }, cond: { type: 'always' } },
    matarFilhoHeredit: { verb: 'do', act: 'execute', tgt: { type: 'heredit', of: 'kids' }, cond: { type: 'always' } },
    pouparFilhoHeredit: { verb: 'not', act: 'assault', tgt: { type: 'heredit', of: 'kids' }, cond: { type: 'always' } }
  };
  const PAIRS = { negarAmparoHeredit: 'ampararHeredit', pouparFilhoHeredit: 'matarFilhoHeredit', boicotarHeredit: 'aceitarHeredit' };
  const on = s => s.cfg.hereditarias !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n; };
  const chance = (s, p) => (s.herRng ??= World.random(s.cfg.seed + '-heredit'))() < p;

  function genes(s, a) {
    if (a.herg) return a.herg;
    const rng = World.random(s.cfg.seed + '-heredit-' + a.id), m = s.all[a.mother], f = s.all[a.father], g = {};
    for (const k in DIS) {
      const q = DIS[k].freq * (s.cfg.hereditariasFreq ?? 1);
      const from = p => rng() < (p ? genes(s, p)[k] / 2 : q) ? 1 : 0;
      g[k] = from(m) + from(f);
    }
    return a.herg = g;
  }
  const list = (s, a) => { if (!on(s)) return []; const g = genes(s, a); return Object.keys(DIS).filter(k => g[k] >= (DIS[k].dom ? 1 : 2)); };
  const has = (s, a) => !!a && list(s, a).length > 0;
  const kidsWith = (s, a) => (a.kids || []).filter(id => { const k = s.all[id]; return k && !k.dead && has(s, k); });
  // Alvo de cláusula de conduta: chamado por Conduct.matchTarget.
  const target = (s, a, t, b) => !!b && b !== a && has(s, b) && (t.of !== 'kids' || !!a.kids?.includes(b.id));

  function install(active) {
    if (typeof Social === 'undefined' || typeof Conduct === 'undefined') return;
    Conduct.ACTS.amparar = 'amparar';
    for (const k in RULES) {
      if (active) { Social.RULES[k] ??= { label: () => RULES[k] }; if (CLAUSES[k]) Conduct.NORMS[k] ??= { label: RULES[k], c: CLAUSES[k] }; }
      else { delete Social.RULES[k]; delete Conduct.NORMS[k]; }
    }
    for (const k in PAIRS) { if (active) Conduct.MIRROR[k] = PAIRS[k]; else delete Conduct.MIRROR[k]; }
    if (typeof Cond === 'undefined') return;
    Cond.FACTS.hereditaria = { label: 'Tenho doença hereditária', type: 'bool', get: (s, a) => has(s, a) };
    Cond.FACTS.filhoHereditario = { label: 'Tenho filho com doença hereditária', type: 'bool', get: (s, a) => kidsWith(s, a).length > 0 };
  }
  const init = s => { install(on(s)); if (on(s)) for (const a of s.agents) genes(s, a); };

  // Uma vez por minuto, depois de health.js (que repõe a.sickMult).
  function minute(s, m) {
    if (!on(s)) return;
    let n = 0;
    for (const a of s.agents) {
      if (a.dead) continue;
      const l = list(s, a);
      if (!a.herVisto) { a.herVisto = true; if (l.length && a.mother != null && a.age < 1) s.emit('grow', a.id, a.name + ' nasceu com ' + l.map(k => DIS[k].name).join(' e ') + '.', 0); }
      if (l.length) {
        n++;
        for (const k of l) { a.sickMult = (a.sickMult ?? 1) * DIS[k].work; a.energy = max(0, a.energy - DIS[k].drain); }
      }
      // Costume de não amparar: tinha comida de sobra, um parente doente passava fome ali perto e nada foi levado.
      if (a.adult && food(s, a) > 3) for (const b of s.agents) {
        if (b !== a && !b.dead && b.energy < 35 && Life.kin(a, b) && hypot(a.x - b.x, a.y - b.y) < 300 && has(s, b) && chance(s, .03)) Social.record(s, a, 'negarAmparoHeredit');
      }
    }
    m.hereditarias = n;
  }

  // ---------- Amparo ----------
  const food = (s, a) => s.econ.foodOf(a.stock);
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || food(s, a) < 1) return;
    const duty = Social.rule(s, 'ampararHeredit', a);
    for (const b of s.agents) {
      if (b === a || b.dead || b.energy >= 60 || (b.herAmparo || 0) > s.frame || hypot(a.x - b.x, a.y - b.y) > 380 || !has(s, b)) continue;
      // Sem norma, só parentes e gente com laço; com a norma, qualquer um que tenha a doença.
      const w = Life.kin(a, b) ? .7 : min(1, a.ties.get(b.id) || 0);
      if (w < .12 && !duty) continue;
      const v = max(w, .15) * a.solidarity * (s.cfg.altruism ?? 1) * (60 - b.energy) / 30 - ctx.work(.1) - ctx.travel(b);
      ctx.consider({ kind: 'amparar', site: b, t: .1, aim: { x: b.x, y: b.y } }, v);
    }
  }
  function finish(s, a, t) {
    const b = t.site;
    if (!b || b.dead || hypot(a.x - b.x, a.y - b.y) > 90) { a.detail = 'Não encontrou quem ia amparar.'; return 0; }
    let due = .8, sent = 0;
    for (const k of s.econ.FOOD) { if (due <= 1e-9) break; const n = s.econ.give(a, b, k, min(due, a.stock[k] || 0)); due -= n; sent += n; }
    if (!sent) { a.detail = 'Não tinha comida para levar.'; return 0; }
    b.herAmparo = s.frame + 2 * FPM; tally(s, 'hereditAmparos'); tally(s, 'hereditComida', sent); Social.tie(a, b, .1);
    a.detail = 'Levou comida a ' + b.name + ', que tem doença de família.';
    if (chance(s, .2)) Social.record(s, a, 'ampararHeredit');
    if (a.kids?.includes(b.id) && chance(s, .2)) Social.record(s, a, 'pouparFilhoHeredit');
    return 1;
  }
  const label = (s, a, t) => ['Levando comida a ' + (t.site?.name || 'alguém'), 'gift'];

  // Chamado por Conduct.after: agredir o próprio filho que tem a doença é a prática de onde a norma pode nascer.
  function observe(s, a, t) {
    if (!on(s) || t.kind !== 'assault' || !a.kids?.includes(t.site?.id) || !has(s, t.site)) return;
    tally(s, 'hereditAgressoesFilho'); if (t.site.dead) tally(s, 'hereditFilhosMortos');
    if (chance(s, .25)) Social.record(s, a, 'matarFilhoHeredit');
  }
  // Chamado no encontro (social.js): true quando um dos dois recusa o acordo por causa da doença do outro.
  function refuses(s, a, b) {
    if (!on(s)) return false;
    for (const [x, y] of [[a, b], [b, a]]) {
      if (!has(s, y)) continue;
      const no = Social.rule(s, 'boicotarHeredit', x), yes = Social.rule(s, 'aceitarHeredit', x);
      if (no && !yes) {
        Social.tally(s, x, true, no); tally(s, 'hereditRecusas'); s.acc.punish++;
        if (chance(s, .3)) s.emit('punish', x.id, x.name + ' recusou negociar com ' + y.name + ', que tem doença de família.', 0, (a.x + b.x) / 2, (a.y + b.y) / 2);
        return true;
      }
      if (yes) Social.tally(s, x, true, yes);
      // O costume nasce do caso: rancor ou má fama somados à doença, ou um laço que a doença não desfez.
      else if ((x.grudge.get(y.id) || 0) > 1 || Social.cheater(x, y.id)) { if (chance(s, .1)) Social.record(s, x, 'boicotarHeredit'); }
      else if ((x.ties.get(y.id) || 0) > .3 && chance(s, .02)) Social.record(s, x, 'aceitarHeredit');
    }
    return false;
  }
  // Herança medida: filhos (nascidos de pai e mãe conhecidos) separados por quantos pais tinham o traço visível ou escondido.
  function summary(s) {
    const out = { vivos: 0, comDoenca: {}, porCopiasDosPais: {} };
    for (const a of s.all) {
      if (!a) continue;
      const g = genes(s, a), m = s.all[a.mother], f = s.all[a.father];
      if (!a.dead) { out.vivos++; for (const k of list(s, a)) out.comDoenca[k] = (out.comDoenca[k] || 0) + 1; }
      if (m && f) for (const k in DIS) {
        const key = k + ':' + (genes(s, m)[k] + genes(s, f)[k]), c = out.porCopiasDosPais[key] ??= { filhos: 0, comTraco: 0, doentes: 0 };
        c.filhos++; if (g[k]) c.comTraco++; if (g[k] >= (DIS[k].dom ? 1 : 2)) c.doentes++;
      }
    }
    return out;
  }
  install(true);
  return { KINDS, DIS, init, minute, options, finish, label, genes, list, has, target, observe, refuses, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Heredit', ordem: 160, mod: Heredit });
