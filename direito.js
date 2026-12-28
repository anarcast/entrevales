/* Direito: a propriedade que os outros aceitam, separada da que se impõe (Issue #651, CT-7; SPEC_CUSTOS_TRANSACAO_E_REIFICACAO, 6.1).
   l.recog (terras) e c.recog (cavernas) continuam medindo a FORÇA: quem recua por medo ou por prestígio. Aqui fica o DIREITO: o quanto cada
   pessoa age como se a coisa fosse de alguém sem precisar temer. Vale para terra, casa, obra, fundo e rebanho (não para cada árvore).
   Guardado por observador (a.direito, até 40 coisas, meia-vida de 40 min sem reforço): coisa -> {dono, v}. Cada um tem a sua ideia de
   quem é o dono, então dois povos podem reconhecer donos diferentes para o mesmo lugar.
   Sobe quando a pessoa: vê o dono presente e acordado junto da coisa (fraco, contínuo; cerca ajuda um pouco); evita a terra sem ninguém
     vigiando (médio) — com alguém vigiando, quase nada; paga a taxa do dono (médio); assina pacto sobre a coisa (forte); presencia herança
     ou cessão (forte). Quem já trata coisas desse tipo como tendo dono (Reify, chave prop:<tipo>) aprende mais depressa.
   Cai com o abandono (esmaece), com quem usa contra a regra do dono e com a evidência de que o dono é outro.
   O que muda: (1) quem reconhece usa e saqueia menos por conta própria, mesmo sem vigia; (2) o dono aceito precisa vigiar menos;
     (3) a terra de quem morre passa ao herdeiro na medida em que os vizinhos a aceitavam (antes se perdia sempre);
     (4) dá para ceder ou vender um pedaço também a quem tem pouca relação com o dono, mas o reconhece.
   Não vale para quem não reconhece: contra esse só a força. Garantia de dívida fica para CT-13; título escrito, para o cartório.
   cfg.direito=0 desliga. Não usa sorteio nem move bens. Medidas: Direito.summary(s) e s.tot.direito*. */
const Direito = (() => {
  'use strict';
  const { hypot } = Math;
  const FPM = 120, CABE = 40, MEIA = 40 * FPM, VISTA = 200, VIGIA = 240;
  // Escala: o ano do jogo dura 2 min, o mesmo passo desta conta. Dez anos vendo o dono cuidar dão perto de dois terços.
  const VER = .15, MARCA = .03, EVITA = .15, MEDO = .01, TAXA = .08, PACTO = .35, TESTEMUNHA = .3;
  const on = s => s.cfg.direito !== 0;
  const tally = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const d = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const tipo = o => o.kind === 'land' ? 'terra' : o.kind === 'cave' ? 'casa' : o.kind === 'work' ? 'obra' : o.kind === 'fund' ? 'fundo' : o.kind === 'animal' ? 'rebanho' : null;
  // Dono de fato, como o jogo já o trata: 'p<pessoa>', 'g<grupo>' ou null.
  function dono(s, o) {
    if (o.kind === 'land') return o.commons ? null : o.group != null ? 'g' + o.group : 'p' + o.owner;
    if (o.kind === 'cave') {const own=CavernaUso.on(s)?Social.owner(s,o):o.abandoned||!o.owner?null:{id:o.owner.id};return own?'p'+own.id:null;}
    if (o.kind === 'fund') return o.built && o.group != null && o.group >= 0 ? 'g' + o.group : null;
    if (o.kind === 'work') { if (!o.done) return null; const w = Social.owner(s, o); return w ? 'p' + w.id : o.owner >= 0 ? 'p' + o.owner : null }
    if (o.kind === 'animal') { if (o.wild) return null; const w = Social.owner(s, o); return w ? 'p' + w.id : null }
    return null;
  }
  // Um rebanho é uma coisa só para quem olha: uma lembrança por dono, não por cabeça.
  const chave = (o, dn) => o.kind === 'animal' ? 'rebanho:' + dn : o.uid;
  const deDentro = (s, a, dn) => {
    if (dn[0] === 'g') { const g = +dn.slice(1); return a.group === g || !!a.adopt?.has(g) }
    const o = s.all[+dn.slice(1)]; return !!o && (o === a || o.cave === a.cave);
  };
  const agora = (s, m) => m.v * Math.pow(.5, (s.frame - m.f) / MEIA);
  function ponto(s, a, key, t, dn, w) {
    if (!a || a.dead || !dn || !key) return;
    const M = a.direito ??= new Map(), m = M.get(key) || { dono: dn, v: 0, f: s.frame };
    m.v = agora(s, m); m.f = s.frame;
    if (typeof Reify !== 'undefined') { w *= .7 + .6 * (a.instBelief?.['prop:' + t]?.s || 0) }
    if (m.dono === dn) m.v += w * (1 - m.v);
    else { m.v -= w; if (m.v <= 0) { m.dono = dn; m.v = -m.v } }
    M.delete(key); M.set(key, m);
    if (M.size > CABE) { let k = null, b = 9; for (const [q, x] of M) { const v = agora(s, x); if (q !== key && v < b) { b = v; k = q } } M.delete(k) }
    if (m.dono === dn && typeof Reify !== 'undefined') { Reify.use(s); Reify.bump(a, 'prop:' + t, .25 * w) }
  }
  const marca = (s, a, o, w, dn = dono(s, o)) => { if (on(s) && dn && !deDentro(s, a, dn)) ponto(s, a, chave(o, dn), tipo(o), dn, w) };
  // Quanto a reconhece que `o` é de quem o ocupa hoje.
  function de(s, a, o, dn = dono(s, o)) {
    if (!dn || !a.direito?.size) return 0;
    const m = a.direito.get(chave(o, dn)); return m && m.dono === dn ? agora(s, m) : 0;
  }
  // Aceitação entre os adultos de fora que convivem com o lugar.
  function aceito(s, o) {
    const dn = dono(s, o); if (!dn) return 0;
    const c = o.kind === 'animal' ? null : o._dir; if (c && c.f === s.tick && c.dn === dn) return c.v;
    let v = 0, n = 0; for (const b of s.agents) if (b.adult && !b.dead && d(b.cave || b, o) < (o.r || 0) + 260 && !deDentro(s, b, dn)) { v += de(s, b, o, dn); n++ }
    v = n ? v / n : 0; if (o.kind !== 'animal') o._dir = { f: s.tick, dn, v }; return v;
  }

  // ---------- Fontes ----------
  function minute(s) {
    if (!on(s) || s.tick % 2) return;
    const W = s.world, seen = new Set(), acordado = a => a.task?.kind !== 'sleep', coisas = [];
    for (const l of s.lands || []) if (!l.dead) coisas.push(l);
    for (const a of s.agents) if (a.cave?.kind === 'cave' && !seen.has(a.cave)) { seen.add(a.cave); coisas.push(a.cave) }
    for (const w of s.works || []) if (w.done) coisas.push(w);
    for (const f of W.funds) if (f.built) coisas.push(f);
    const reb = new Set(); for (const n of W.animals) if (!n.dead && !n.wild) { const dn = dono(s, n); if (dn && !reb.has(dn)) { reb.add(dn); coisas.push(n) } }
    for (const o of coisas) {
      const dn = dono(s, o); if (!dn) continue;
      const raio = (o.r || 0) + 80, perto = s.agents.filter(b => !b.dead && b.adult && Math.abs(b.x - o.x) < raio + VISTA && d(b, o) < raio + VISTA);
      if (perto.length < 2) continue;
      const cuida = perto.some(b => acordado(b) && d(b, o) < raio && (dn[0] === 'g' ? b.group === +dn.slice(1) : b.id === +dn.slice(1)));
      const cerca = o.kind === 'land' ? o.fence.h.filter(h => h > 0).length / o.fence.h.length : 0;
      if (cuida || cerca) for (const b of perto) if (acordado(b)) marca(s, b, o, (cuida ? VER : 0) + MARCA * cerca, dn);
      if (o.kind !== 'land') continue;
      for (const [id, f] of o.det) {
        const b = s.all[id]; if (!b || b.dead || s.frame - f > 2 * FPM) continue;
        const vigiado = [...o.guards].some(g => !g.dead) || Lands.owners(s, o).some(g => g !== b && d(g, b) < VIGIA);
        marca(s, b, o, vigiado ? MEDO : EVITA, dn); tally(s, vigiado ? 'direitoMedo' : 'direitoEvita');
      }
    }
  }
  // Uso de terra alheia (lands.js): pagar reconhece; usar contra a regra do dono contesta.
  function uso(s, a, l, pagou, quebrou) {
    if (!on(s)) return;
    if (pagou) marca(s, a, l, TAXA);
    else if (quebrou) { const m = a.direito?.get(l.uid); if (m && m.dono === dono(s, l)) { m.v = agora(s, m) * .75; m.f = s.frame; tally(s, 'direitoContesta') } }
  }
  // Pacto sobre a coisa (social.js, startPact): quem promete se abster, ou recebe licença, reconhece o outro como dono.
  function pacto(s, p, a, b) {
    if (!on(s)) return;
    for (const [x, y, list] of [[a, b, p.ta], [b, a, p.tb]]) for (const c of list) {
      const o = c.obj && s.objects.get(c.obj); if (!o || !tipo(o)) continue;
      const quem = c.verb === 'abstain' ? x : c.verb === 'grant' ? y : null, outro = quem === x ? y : x; if (!quem) continue;
      const dn = dono(s, o); if (dn && deDentro(s, outro, dn)) { marca(s, quem, o, PACTO, dn); tally(s, 'direitoPacto'); if(typeof Cartorio!=='undefined')Cartorio.witness(s,o,x) }
    }
  }
  function testemunha(s, o, lugar = o) { if (!on(s)) return; if(typeof Cartorio!=='undefined'){Cartorio.witness(s,o,lugar);if(o.parentLandUid)Cartorio.movement(s,o,o.tenure==='freehold'?'venda':'divisao',null,dono(s,o))} for (const b of s.agents) if (!b.dead && b.adult && d(b, lugar) < 250) { marca(s, b, o, TESTEMUNHA); tally(s, 'direitoTestemunha') } }

  // ---------- Efeitos ----------
  // Freio próprio, sem medo: quanto custa a esta pessoa usar ou tomar o que reconhece como de outro.
  const peso = a => .5 * (.3 + .7 * (a.trust ?? .5));
  function freio(s, a, o) { if (!on(s) || !a.direito?.size || !tipo(o)) return 0; const dn = dono(s, o); return dn && !deDentro(s, a, dn) ? peso(a) * de(s, a, o, dn) : 0 }
  // Parte da vigia que ainda faz falta.
  const vigia = (s, l) => on(s) ? 1 - .6 * aceito(s, l) : 1;
  // Morte (social.js): a terra segue com o herdeiro se os vizinhos a aceitavam; quem convive com ele transfere o reconhecimento.
  function herda(s, a, heir) {
    if (!on(s)) return;
    const velho = 'p' + a.id, novo = heir && 'p' + heir.id;
    for (const l of s.lands || []) if (!l.dead && l.group == null && !l.commons && l.owner === a.id && l.parentLandUid == null) {
      const v = heir ? aceito(s, l) : 0; tally(s, 'direitoMorte');
      if (v < .1) continue;
      l.owner = heir.id; l.recog *= v; tally(s, 'direitoHerda'); if(typeof Cartorio!=='undefined'){Cartorio.movement(s,l,'heranca',velho,novo);Cartorio.witness(s,l)}
      s.emit('rule', heir.id, heir.name + ' herdou a terra de ' + a.name + ', com o reconhecimento dos vizinhos.', 1, l.x, l.y);
    }
    if (novo) for (const b of s.agents) if (b.direito?.size && (d(b, a) < 250 || Social.familiarity(b, heir, s.frame) > .3)) for (const [k, m] of [...b.direito]) if (m.dono === velho) {
      if (k === 'rebanho:' + velho) { b.direito.delete(k); if (!b.direito.has('rebanho:' + novo)) b.direito.set('rebanho:' + novo, { ...m, dono: novo, v: m.v * .8 }) }
      else { m.dono = novo; m.v *= .8 }
    }
  }
  function summary(s) {
    const t = s.tot || {}, por = {}; let coisas = 0;
    for (const a of s.agents) if (a.direito) for (const [, m] of a.direito) if (agora(s, m) > .1) coisas++;
    const media = (n, L) => { const v = L.filter(o => dono(s, o)).map(o => aceito(s, o)); por[n] = v.length ? +(v.reduce((x, y) => x + y, 0) / v.length).toFixed(2) : null };
    media('terra', (s.lands || []).filter(l => !l.dead)); media('casa', [...new Set(s.agents.map(a => a.cave))].filter(c => c?.kind === 'cave')); media('obra', (s.works || []).filter(w => w.done)); media('fundo', s.world.funds.filter(f => f.built));
    return { lembrancas: coisas, aceitacao: por, ...Object.fromEntries(Object.entries(t).filter(([k]) => k.startsWith('direito'))) };
  }
  return { minute, dono, de, aceito, marca, uso, pacto, testemunha, freio, vigia, herda, summary };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Direito', ordem: 201, mod: Direito });
