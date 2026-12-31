/* casa-admin.js — CO-13 (#778), começo: a administração do fundo como lugar, que pode nascer, crescer, parar em qualquer degrau ou nunca surgir.
   Degraus: 0 na cabeça de quem cuida (MapaFundo.guia) · 1 um canto, onde quem passa deixa notícia · 2 um cômodo, onde alguém fica em certas horas e as
   pessoas aprendem o horário · 3 uma casa coberta, com lugar para guardar. Nada é nomeado de antemão e nenhum degrau dá bônus: o ganho é só uma notícia
   que chegou, uma queixa ouvida, uma viagem que não se fez.
     DEIXAR (darNoticia, ou de passagem)  quem passa conta o que sabe: estoque do fundo, lugares vistos, falta que sentiu, fome em casa, obra parada. Quem esconde, esconde.
     LER (lerPosto)       quem cuida junta as notícias; quem vai buscar algo vê no mural se há. Tudo com data, autor e uma boca a mais.
     FICAR (plantao)      quem atende ouve quem está ali e responde. Depender dele para saber dá-lhe poder (deferência de ofício); mural sem ninguém não dá.
     CONFERIR (conferePosto) outro membro, que não seja parente de quem atende, compara a nota do estoque com o estoque. Nota errada custa confiança.
   GUARDAR: sem ninguém que escreva cabem 8 sinais (barro, varas, nós), e perdem precisão; com escrita, 30. Ao tempo, a chuva leva notas; fogo e abandono também.
   CONSTRUIR: abrir o canto vale as perguntas que ele poupa menos o que custa mantê-lo: com poucos, andar e perguntar é mais barato. A casa vale as notícias
   que o canto está perdendo, repartidas entre quem ajuda. O gasto (minutos e material) fica à vista na janela do fundo.
   Sem s.rng. cfg.casaAdmin=0 desliga. Falta (depende de outras peças): repartir encargos ali (OR-16, OR-17), função e cômodos (CO-4, CO-8).
   Medidas: s.tot.adm* . */
var CasaAdmin = (() => {
  'use strict';
  const FPM = 120, PERTO = 65, CASA = { w: 6, s: 2, h: 2.4 }, KINDS = new Set(['abrirPosto', 'darNoticia', 'lerPosto', 'plantao', 'conferePosto', 'erguePosto']), RODA = 5; // de quanto em quanto tempo quem cuida precisa ouvir cada um
  const on = s => s.cfg.casaAdmin !== 0 && typeof MapaFundo !== 'undefined' && MapaFundo.on(s) && Relatos.on(s);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x)), idade = (s, f) => Math.max(0, (s.frame - f) / FPM);
  const conta = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const meu = (s, a) => { const f = a.fund != null ? s.world.funds[a.fund] : null, C = f?.built ? s.cons?.F?.[f.id] : null; return C?.mem?.has(a.id) ? { f, C, p: C.posto || null } : null };
  const gente = (s, C) => [...C.mem].map(i => s.all[i]).filter(b => b && !b.dead && b.adult);
  const parente = (a, b) => a === b || typeof Life !== 'undefined' && Life.kin(a, b);
  const confia = (s, a, p, r) => typeof InfoBusca === 'undefined' ? 1 : InfoBusca.trust(s, a, 'posto', 'tabuleta:' + p.uid);

  // ---------- O que cada um tem a contar ----------
  function noticias(s, a, f, p) {
    const L = [], r = Relatos.report(a, 'fundo:' + f.id); if (r && r.hops <= 1 && idade(s, r.frame) < 10) L.push({ k: 'fundo', f: r.frame, autor: r.author, h: r.hops, v: r.values });
    for (const [key, t] of a.idaVazia || []) { const [id, k] = key.split('|'); if (+id === f.id && idade(s, t) < 6) L.push({ k: 'falta:' + k + ':' + a.id, f: t, autor: a.id, h: 0, v: { [k]: 1 } }) }
    if (a.energy < 45) L.push({ k: 'fome:' + a.id, f: s.frame, autor: a.id, h: 0, v: { gente: 1 + s.agents.filter(b => !b.dead && !b.adult && b.cave === a.cave).length } });
    let n = 0; for (const r of [...(a.vistos?.values() || [])].reverse()) { if (n >= 3) break; if (r.h > 1 || idade(s, r.f) > 15 || calado(s, a, p, r)) continue; n++; L.push({ k: 'lugar:' + r.b, f: r.f, autor: r.autor, h: r.h, v: {}, r }) }
    for (const w of s.works || []) if (!w.done && !w.dead && w.builders?.has(a.id) && dist(w, f) < 600) L.push({ k: 'obra:' + w.uid, f: s.frame, autor: a.id, h: 0, v: { feito: Math.round(Works.progress(w) * 100) } });
    return L.filter(n => { const v = p.notas.get(n.k); return !v || v.f < n.f - (n.k.startsWith('lugar') ? 4 : 1.5) * FPM });
  }
  // O achado bom não se põe no mural quando se pensa pouco nos outros ou se guarda mágoa de quem atende (a mesma regra da conversa).
  const calado = (s, a, p, r) => r.autor === a.id && Object.entries(r.R).some(([k, e]) => e.q === 2 && s.econ.GOODS[k]) && ((a.solidarity ?? .5) < .35 || p.quem != null && (a.grudge?.get(p.quem) || 0) > 1);
  const cabe = (s, p) => p.escrita > s.frame - 40 * FPM ? 30 : 8;
  function poe(s, p, a, n) {
    const sinais = cabe(s, p) === 8, v = sinais ? Object.fromEntries(Object.entries(n.v).map(([k, q]) => [k, q > 2 ? Math.round(q / 2) * 2 : q])) : { ...n.v };
    p.notas.delete(n.k); p.notas.set(n.k, { ...n, leu: null, v, h: n.h + 1, por: a.id }); if (a.writing_system) p.escrita = s.frame;
    while (p.notas.size > cabe(s, p)) { p.notas.delete(p.notas.keys().next().value); p.perde++; conta(s, 'admNotaSemLugar') } conta(s, 'admNotas');
  }
  // Ler: cada notícia vira o que já existe na cabeça da pessoa (relato, mapa, queixa ouvida), nunca um número somado.
  function le(s, a, f, C, p) {
    let n = 0; const cuida = MapaFundo.guia(s, f, C) === a; for (const x of p.notas.values()) {
      if (x.leu?.has(a.id)) continue; (x.leu ??= new Set()).add(a.id);
      if (x.k === 'fundo') { const v = Relatos.report(a, 'fundo:' + f.id); if (!v || v.frame < x.f) { Relatos.remember(s, a, 'fundo:' + f.id, x.v, { author: x.autor, frame: x.f, hops: x.h, via: x.por, source: 'tabuleta:' + p.uid }); n++ } }
      else if (x.k.startsWith('lugar:')) { const b = +x.k.slice(6), v = a.vistos?.get(b); if (a.id !== x.por && (!v || v.f < x.f)) { (a.vistos ??= new Map()).set(b, { ...x.r, via: x.por, h: x.h }); n++ } }
      else if (cuida && x.k.startsWith('falta:') && typeof Cabeca !== 'undefined') { const [, k, id] = x.k.split(':'), O = (a.cabeca ??= { ouvi: new Map(), rende: {}, feito: [] }).ouvi, key = f.id + '|' + k, M = O.get(key) || new Map(); if ((M.get(+id) ?? -1) < x.f) { M.set(+id, x.f); O.set(key, M); n++; conta(s, 'admQueixaOuvida') } }
      else if (cuida && x.k.startsWith('fome:')) { Relatos.remember(s, a, 'necessidade:' + x.autor, { comida: x.v.gente }, { author: x.autor, frame: x.f, hops: x.h, via: x.por, source: 'tabuleta:' + p.uid }); n++ }
      else if (x.k.startsWith('obra:') && !(x.v.feito >= 100)) { a.postoObra = { uid: x.k.slice(5), ate: s.frame + 4 * FPM }; n++ }
    } p.lidas += n; conta(s, 'admNoticiaLida', n); return n;
  }

  // ---------- Opções ----------
  const recente = (s, a, b) => s.frame - (a.contactHistory?.get(b.id)?.last ?? -1e9) < RODA * FPM;
  // Quanto custa a quem cuida ir ouvir quem não encontrou, por minuto; o canto poupa a parte de quem passa por ali.
  function poupa(s, a, C, ctx) {
    const G = gente(s, C).filter(b => b !== a), longe = G.filter(b => !recente(s, a, b)); if (!longe.length) return 0;
    const um = Math.min(.25 * Math.max(.3, a.vAvg ?? 1), ctx.work(.15) + longe.reduce((v, b) => v + ctx.travel(b.cave || b), 0) / longe.length); const passam = longe.filter(b => s.frame - (C.passou?.get(b.id) ?? -1e9) < RODA * FPM).length; return um * (passam - 2) / RODA; // manter o canto custa duas perguntas
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult || a.energy < 25 || a.dentro) return; const m = meu(s, a); if (!m) return; const { f, C, p } = m, cuida = MapaFundo.guia(s, f, C) === a;
    if (!p) {
      if (!cuida || a.stock.w + a.cave.stock.w < 1 || (a.admAt || 0) > s.frame) return; a.admAt = s.frame + FPM; const v = poupa(s, a, C, ctx); if (!(v > 0)) return; const site = lugar(s, a, f);
      ctx.consider({ kind: 'abrirPosto', site, fund: f.id, t: .3 }, Valor.projeto(s, a, { fluxoPorMin: v, custoMaterial: ctx.V.w || .3, custoTurno: ctx.work(.3) + ctx.travel(site) })); return;
    }
    const via = ctx.travel(p), va = a.vAvg ?? 1, soli = a.solidarity ?? .5, chefe = p.quem != null ? Social.rel(a, p.quem) : .5, hora = horaBoa(s, p) ? .15 : 0;
    if (!cuida && s.frame > (a.admDeu || 0)) { const L = noticias(s, a, f, p); if (L.length) { const queixa = L.some(n => n.k.startsWith('falta') || n.k.startsWith('fome')); ctx.consider({ kind: 'darNoticia', site: p, fund: f.id, t: .1 }, va * ((.15 + .1 * Math.min(4, L.length)) * soli * (.5 + chefe) + (queixa ? .45 : 0) + hora) - ctx.work(.1) - via) } }
    // Quem precisa de algo do fundo olha o mural antes; quem cuida lê o que chegou desde a última vez.
    if (s.frame > (a.admLeu || 0) + FPM) {
      const novas = [...p.notas.values()].filter(x => x.f > (a.admLeu || 0) && x.por !== a.id), duv = typeof InfoBusca !== 'undefined' ? InfoBusca.doubt(s, a, 'fundo:' + f.id) : .5, perda = typeof InfoBusca !== 'undefined' ? InfoBusca.loss(s, a, 'fundo:' + f.id) : 0;
      const est = novas.some(x => x.k === 'fundo'); const v = cuida ? va * .2 * Math.min(5, novas.length) : est ? (duv * .4 * va * (a.energy < 60 ? 1 : .4) + perda) * confia(s, a, p) * 2 : 0; if (novas.length && v > 0) ctx.consider({ kind: 'lerPosto', site: p, fund: f.id, t: .1 }, v - ctx.work(.1) - via);
    }
    // Ficar ali: vale pelo tanto de gente que tem vindo. Quem já atende sabe o serviço; outro só entra se pensa nos outros.
    if (cuida || p.quem === a.id || p.quem == null && soli > .65) ctx.consider({ kind: 'plantao', site: p, fund: f.id, t: .5 }, va * (.35 * Math.min(4, p.vem) * (cuida ? 1 : .5 + .5 * soli) + (p.quem === a.id ? .1 : 0)) - ctx.work(.25) - via);
    const nota = p.notas.get('fundo'), q = s.all[p.quem]; if (nota && q && !parente(a, q) && nota.por !== a.id && !p.conferida?.has?.(nota.f) && dist(p, f) < 200) { const susp = clamp(1 - Social.rel(a, q.id)) + (typeof InfoBusca !== 'undefined' ? InfoBusca.loss(s, a, 'fundo:' + f.id) : 0) + .15 * Math.min(1, C.skimmed || 0); ctx.consider({ kind: 'conferePosto', site: f, fund: f.id, t: .25 }, va * susp * (.4 + .4 * soli) - ctx.work(.25) - ctx.travel(f)) }
    if (p.grau >= 1 && p.grau < 3) { const flux = casaVale(s, a, C, p, ctx); if (flux > 0) { const lack = ['w', 's'].find(k => p.obra[k] < CASA[k] && a.stock[k] + a.cave.stock[k] >= 1), tudo = ['w', 's'].every(k => p.obra[k] >= CASA[k]), turnos = (CASA.w - p.obra.w) / 2 + (CASA.s - p.obra.s) / 2 + (CASA.h - p.obra.h) / .6, ajuda = Math.max(1, Math.min(turnos, gente(s, C).length / 3)); if (lack || tudo) ctx.consider({ kind: 'erguePosto', site: p, fund: f.id, give: lack || null, t: lack ? .25 : .6 }, Valor.projeto(s, a, { fluxoPorMin: flux, turnosFaltam: turnos / ajuda, partilha: (cuida ? 1 : .3 + .7 * soli), custoMaterial: 0, custoTurno: ctx.work(lack ? .25 : .6) + via + (lack ? 2 * (ctx.V[lack] || .2) * .5 : 0) })) } }
  }
  // O que a casa evitaria, por minuto: notas levadas pela chuva e notas sem lugar, cada uma ao preço de ir perguntar de novo.
  const casaVale = (s, a, C, p, ctx) => p.perdeMin * Math.min(.25 * Math.max(.3, a.vAvg ?? 1), ctx.work(.15) + .4) - .02;
  function lugar(s, a, f) { // junto à casa de registros, se houver uma a mão; senão, ao lado do fundo
    const h = (s.arch?.houses || []).find(h => !h.dead && dist(h, f) < 250 && (h.keeper === a.id || s.all[h.keeper]?.group === a.group)); const o = h || f, L = [[34, 16], [-34, 16], [30, -20], [-30, -20], [0, 38]];
    for (const [x, y] of L) if (s.world.bank(o.x + x, o.y + y) >= 14) return { x: o.x + x, y: o.y + y, kind: 'spot', uid: 'spotAdm', junto: h ? 'casa de registros' : 'fundo' }; return { x: o.x, y: o.y, kind: 'spot', uid: 'spotAdm', junto: h ? 'casa de registros' : 'fundo' };
  }
  const hora = s => Math.min(3, Math.floor(Life.phase(s) * 4)), HORA = ['de manhã', 'ao meio-dia', 'à tarde', 'à noite'], horaBoa = (s, p) => p.horas[hora(s)] >= 2 && p.horas[hora(s)] === Math.max(...p.horas);

  // ---------- Fazer ----------
  function finish(s, a, t) {
    const m = meu(s, a); if (!on(s) || !m || m.f.id !== t.fund || dist(a, t.site) > 90) return 0; const { f, C } = m; let p = m.p; const usa = (k, n) => { const x = s.econ.use(a, k, n); s.acc.input[k] += x; return x };
    if (t.kind === 'abrirPosto') {
      if (p || a.stock.w + a.cave.stock.w < 1) return 0; usa('w', 1); const id = s.admSerial = (s.admSerial || 0) + 1;
      p = C.posto = { id, uid: 'ADM' + id, kind: 'posto', fund: f.id, x: t.site.x, y: t.site.y, junto: t.site.junto, grau: 1, notas: new Map(), quem: null, horas: [0, 0, 0, 0], plantoes: 0, vem: 0, vieram: 0, perde: 0, perdeMin: 0, lidas: 0, escrita: -1e9, obra: { w: 0, s: 0, h: 0 }, gasto: { min: .3, w: 1, s: 0 }, born: s.frame, uso: s.frame };
      s.register?.(p); conta(s, 'admCanto'); s.emit('build', a.id, a.name + ' abriu um canto para juntar notícias do fundo ' + (f.id + 1) + '.', 1, p.x, p.y); for (const n of noticias(s, a, f, p)) poe(s, p, a, n); return 1;
    }
    if (!p) return 0; p.gasto.min += t.t || .1; p.uso = s.frame;
    if (t.kind === 'darNoticia') { const L = noticias(s, a, f, p); for (const n of L) poe(s, p, a, n); p.vieram++; a.admDeu = s.frame + 2 * FPM; a.detail = L.length ? 'Deixou notícia no canto do fundo.' : 'Já sabiam o que ia contar.'; return L.length ? 1 : 0 }
    if (t.kind === 'lerPosto') { const n = le(s, a, f, C, p); a.admLeu = s.frame; p.vieram += MapaFundo.guia(s, f, C) === a ? 0 : 1; a.detail = n ? 'Soube ali de ' + n + (n > 1 ? ' coisas.' : ' coisa.') : 'Não havia nada novo.'; return n ? 1 : 0 }
    if (t.kind === 'plantao') {
      Relatos.observe(s, a, f); for (const n of noticias(s, a, f, p)) poe(s, p, a, n); let n = 0;
      for (const b of gente(s, C)) { if (b === a || b.dentro || b.task?.kind === 'sleep' || dist(b, p) > PERTO || Lang.intel(a, b) < .35 || Social.rel(b, a.id) < .25) continue; for (const x of noticias(s, b, f, p)) poe(s, p, b, x); le(s, b, f, C, p); b.admLeu = s.frame; Polity.addDefer(b, a, 'oficio', .04); Social.tie(a, b, .02); n++ }
      le(s, a, f, C, p); a.admLeu = s.frame; p.quem = a.id; p.plantoes++; p.horas = p.horas.map(x => x * .9); p.horas[hora(s)]++; p.ouviu = (p.ouviu || 0) + n; conta(s, 'admPlantao'); conta(s, 'admOuvidos', n);
      if (p.grau === 1 && p.plantoes >= 4 && n) { p.grau = 2; conta(s, 'admComodo'); s.emit('build', a.id, a.name + ' passou a atender em hora certa no canto do fundo ' + (f.id + 1) + '.', 1, p.x, p.y) } a.detail = n ? 'Atendeu ' + n + (n > 1 ? ' pessoas.' : ' pessoa.') : 'Esperou e ninguém veio.'; return n ? 1 : 0;
    }
    if (t.kind === 'conferePosto') {
      const nota = p.notas.get('fundo'); Relatos.observe(s, a, f, true); if (!nota) return 0; (p.conferida ??= new Set()).add(nota.f); if (p.conferida.size > 20) p.conferida.delete(p.conferida.values().next().value); conta(s, 'admConferiu');
      let e = 0, n = 0; for (const k of new Set([...Object.keys(nota.v), ...Object.keys(f.stock)])) { const x = f.stock[k] || 0, y = nota.v[k] || 0; e += Math.abs(x - y); n += Math.max(x, y) } const mal = e / Math.max(1, n), nova = idade(s, nota.f) <= 2; if (typeof InfoBusca !== 'undefined') InfoBusca.judge(s, a, 'posto', 'tabuleta:' + p.uid, 1 - mal, 1 / (1 + idade(s, nota.f)));
      if (nova && mal > .35 && nota.por !== a.id) { Social.observe(s, a, nota.por, false, .5); conta(s, 'admNotaErrada'); a.detail = 'A nota não batia com o fundo.' } else a.detail = 'As contas batiam.'; return 1;
    }
    if (t.kind === 'erguePosto') {
      if (p.grau >= 3) return 0; const O = p.obra; if (t.give) { const n = Math.min(2, CASA[t.give] - O[t.give], a.stock[t.give] + a.cave.stock[t.give]); if (!(n > .05)) return 0; const x = usa(t.give, n); O[t.give] += x; p.gasto[t.give] += x } else O.h += t.t * s.econ.sk(a, 'b');
      (p.fez ??= new Map()).set(a.id, (p.fez.get(a.id) || 0) + 1); if (O.w >= CASA.w - .05 && O.s >= CASA.s - .05 && O.h >= CASA.h) { p.grau = 3; conta(s, 'admCasa'); s.emit('build', a.id, 'O fundo ' + (f.id + 1) + ' tem uma casa de administração.', 1, p.x, p.y) } return 1;
    } return 0;
  }
  const label = (s, a, t) => [{ abrirPosto: 'Abrindo um canto de notícias', darNoticia: 'Deixando notícia', lerPosto: 'Olhando o mural do fundo', plantao: 'Atendendo no canto do fundo', conferePosto: 'Conferindo as contas do fundo', erguePosto: 'Erguendo a casa de administração' }[t.kind], 'build'];
  // Quem leu que uma obra parou por falta de gente tende a ir ajudar; quem lá vai buscar já sabe se há.
  const peso = (s, a, o) => a.postoObra && a.postoObra.ate > s.frame && o.kind === 'contribute' && o.work?.uid === a.postoObra.uid ? .25 : 0;

  // Quem passou perto do fundo (ou do canto), e quando: é isso que diz se ali a notícia chegaria sozinha.
  function every10(s) {
    if (!on(s) || !s.cons?.F) return; for (const f of s.world.funds) { const C = f.built && s.cons.F[f.id]; if (!C?.mem) continue; const o = C.posto || f, M = C.passou ??= new Map(); for (const i of C.mem) { const b = s.all[i]; if (b && !b.dead && !b.dentro && dist(b, o) < PERTO) M.set(i, s.frame) } }
  }
  // Quem já está ali por outro motivo conta e olha de passagem, como numa conversa. Só não conta quem pensa pouco nos outros ou não confia em quem atende, a não ser queixa.
  function passa(s, b, f, C, p, q) {
    const v0 = p.gasto.min;
    if (s.frame > (b.admDeu || 0)) { const L = noticias(s, b, f, p), quer = (b.solidarity ?? .5) * (.5 + (p.quem != null ? Social.rel(b, p.quem) : .5)) > .3, D = quer ? L : L.filter(n => n.k.startsWith('falta') || n.k.startsWith('fome')); if (D.length) { for (const n of D) poe(s, p, b, n); b.admDeu = s.frame + 2 * FPM; p.vieram++; p.gasto.min += .05 } }
    if (s.frame > (b.admLeu || 0) + FPM && (b === q || (b.energy < 70 || b.planOrder) )) { if (le(s, b, f, C, p)) { p.gasto.min += .05; if (b !== q) p.vieram++ } b.admLeu = s.frame } if (p.gasto.min > v0) p.uso = s.frame;
  }
  // ---------- A cada minuto ----------
  const DEGRAU = ['na cabeça de quem cuida', 'um canto', 'um cômodo com hora de atender', 'uma casa'];
  function minute(s) {
    if (!on(s) || !s.cons?.F) return;
    for (const f of s.world.funds) {
      const C = s.cons.F[f.id]; if (!C?.mem) continue; if (!f.built) { if (C.posto) fecha(s, C); continue } const p = C.posto, q = MapaFundo.guia(s, f, C); if (C.passou) for (const [i, t] of C.passou) if (s.frame - t > 20 * FPM) C.passou.delete(i);
      if (q) { const r = Relatos.report(q, 'fundo:' + f.id), A = C.adm ??= { sem: { m: 0, i: 0, p: 0 }, com: { m: 0, i: 0, p: 0 } }, x = A[p ? 'com' : 'sem']; x.m++; x.i += r ? Math.min(30, idade(s, r.frame)) : 30; if (/^(inspectInfo|askInfo|requestInfo|consultFund|verLugar)$/.test(q.task?.kind || '')) x.p++ }
      if (!p) continue; for (const b of gente(s, C)) if (!b.dentro && b.task?.kind !== 'sleep' && dist(b, p) < PERTO) passa(s, b, f, C, p, q);
      p.vem = .9 * p.vem + p.vieram * .5; p.vieram = 0; if (p.quem != null && (!s.all[p.quem] || s.all[p.quem].dead || !C.mem.has(p.quem))) p.quem = null;
      for (const [k, x] of p.notas) if (idade(s, x.f) > (p.grau >= 3 ? 25 : 15)) p.notas.delete(k);
      // Ao tempo, a chuva forte leva a nota mais antiga; o fogo leva tudo.
      if (p.grau < 3 && p.notas.size && typeof Climate !== 'undefined' && (Climate.regionAt(s, p.x, p.y)?.rain || 0) > .7 && s.tick % 2 === 0) { p.notas.delete(p.notas.keys().next().value); p.perde++; conta(s, 'admNotaChuva') }
      if (s.fires?.some(x => dist(x, p) < 24)) { if (p.notas.size) conta(s, 'admQueimou'); p.notas.clear(); if (p.grau === 3) { p.grau = 1; p.obra = { w: 0, s: 0, h: 0 } } }
      p.perdeMin = .92 * p.perdeMin + .08 * p.perde; p.perde = 0; if (idade(s, p.uso) > 15) fecha(s, C);
    }
  }
  function fecha(s, C) { s.objects?.delete(C.posto.uid); C.posto = null; conta(s, 'admAbandonado') }

  // ---------- Mostrar ----------
  const num = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  // O que ela virou, pelo que aconteceu ali: mural (ninguém atende), balcão (alguém ouve) ou centro (quase tudo passa por uma pessoa).
  function tipo(p) { if (p.quem == null || p.plantoes < 2) return 'um mural: ninguém atende'; return (p.ouviu || 0) > 12 && (p.ouviu || 0) > p.lidas * .5 ? 'um centro: quase tudo passa por quem atende' : 'um lugar onde se conta e se pergunta' }
  function noFundo(s, f, seguro = String) {
    const C = s.cons?.F?.[f.id]; if (!on(s) || !C?.mem) return ''; const p = C.posto; if (!p) return '';
    const L = [...p.notas.values()], velha = L.length ? Math.round(Math.max(...L.map(x => idade(s, x.f)))) : 0, q = s.all[p.quem], A = C.adm, cmp = A && A.sem.m >= 5 && A.com.m >= 5 ? ` Quem cuida soube do estoque com ${num(A.com.i / A.com.m)} min de atraso; antes do canto, ${num(A.sem.i / A.sem.m)}.` : '';
    return `<p class="subtle"><b>Onde se juntam as notícias:</b> ${DEGRAU[p.grau]}, junto ao ${p.junto === 'fundo' ? 'fundo' : 'lugar das tabuletas'}. ${L.length ? L.length + (L.length > 1 ? ' notícias' : ' notícia') + ', a mais velha de ' + velha + ' min' : 'Sem notícia agora'}. Funciona como ${tipo(p)}${q && p.plantoes > 1 ? '; atende ' + seguro(q.name) + (Math.max(...p.horas) >= 2 ? ', mais ' + HORA[p.horas.indexOf(Math.max(...p.horas))] : '') : ''}.${cmp} <b>Já custou</b> ${num(p.gasto.min)} min de trabalho, ${num(p.gasto.w)} de madeira${p.gasto.s ? ' e ' + num(p.gasto.s) + ' de pedra' : ''}.</p>`;
  }
  // Desenho: um painel com placas de barro, uma por notícia (até seis); com hora de atender, um banco; pronta a casa, paredes e telhado.
  function desenha(c, s, ve) {
    if (!on(s) || !s.cons?.F) return; for (const C of Object.values(s.cons.F)) {
      const p = C?.posto; if (!p || !ve(p.x, p.y, 40)) continue; c.save(); c.translate(p.x, p.y); const R = (k, x, y, w, h) => { c.fillStyle = k; c.fillRect(x, y, w, h) };
      if (p.grau === 3) { R('#9a7448', -13, -13, 26, 13); c.fillStyle = '#5f6b3a'; c.beginPath(); c.moveTo(-16, -13); c.lineTo(0, -24); c.lineTo(16, -13); c.fill(); R('#3f2c1b', 5, -8, 5, 8) } else { R('#6b4a2a', -9, -13, 2, 13); R('#6b4a2a', 7, -13, 2, 13); if (p.obra.w > 0) R('#8c6a43', -9, -15, 18, 2); if (p.grau === 2) R('#7d5a36', 11, -4, 9, 3) }
      R('#a98457', -8, -11, p.grau === 3 ? 11 : 16, 8); const n = Math.min(p.grau === 3 ? 4 : 6, p.notas.size); for (let i = 0; i < n; i++) R('#e6cfa5', -7 + (i % 3) * 5 - (p.grau === 3 ? (i % 3) * 2 : 0), -10 + Math.floor(i / 3) * 4, 3, 3); c.restore();
    }
  }
  const summary = s => { const t = s.tot || {}, P = Object.values(s.cons?.F || {}).filter(C => C?.posto); return { abertos: t.admCanto || 0, agora: P.map(C => C.posto.grau), comodos: t.admComodo || 0, casas: t.admCasa || 0, abandonados: t.admAbandonado || 0, notas: t.admNotas || 0, lidas: t.admNoticiaLida || 0, queixas: t.admQueixaOuvida || 0, plantoes: t.admPlantao || 0, ouvidos: t.admOuvidos || 0, conferidas: t.admConferiu || 0, erradas: t.admNotaErrada || 0, chuva: t.admNotaChuva || 0, semLugar: t.admNotaSemLugar || 0 } };
  return { on, KINDS, options, finish, label, every10, minute, peso, poupa, noFundo, desenha, summary, tipo, noticias, poe, le, DEGRAU };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'CasaAdmin', ordem: 229, mod: CasaAdmin });
