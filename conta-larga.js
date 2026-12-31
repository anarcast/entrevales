/* conta-larga.js — TC-17 (#801), começo: a conta do que não dá lucro.
   Antes, quem pensava numa ponte, muro, templo ou praça pesava só o próprio ganho; o que a obra pouparia a quem não pagou não entrava em lugar nenhum.
     CONTA ESTREITA  o ganho de quem propõe menos o custo para ele (Works, como antes).
     CONTA LARGA     a mesma, mais o que os outros DISSERAM que ganhariam, pesado pelo quanto quem propõe se importa e confia; e conta com a ajuda de quem a prometeu.
   Ninguém sabe o ganho alheio: quem tem a ideia conta em conversa e a pessoa responde pelo próprio caso, com os valores dela. Quem apoia espalha e traz respostas.
   Quem quer que a obra saia sem dar trabalho pode dizer que quer mais do que quer; quem pensa pouco nos outros e gosta de fraude faz isso.
     DECIDIR NO MENOR LUGAR QUE CONTÉM O EFEITO: se só gente do mesmo abrigo ganha, decide o abrigo; se só gente do mesmo grupo, o grupo; se de vários, os atingidos.
   Quando a conta estreita recusa e a larga aceita, quem propõe chama os atingidos que estão por perto e eles votam (decidirObra),
   ou junta promessas de porta em porta até ter mais da metade. Passou: quem disse sim conta
   como ajuda, e segue pesando os outros quando trabalha. Não passou: a ideia descansa. A obra pode ser recusada nas duas contas.
     PARA QUÊ: poupar minutos (ponte, moinho, cais, casa de comércio), proteger (muro, torre), ligar gente (praça) ou enriquecer as formas de vida (templo).
   Ninguém recebe bônus. Sem s.rng. cfg.contaLarga=0 desliga. Falta: escolher o lugar e os passos (CO-18). Medidas: s.tot.larga* . */
var ContaLarga = (() => {
  'use strict';
  const FPM = 120, VALE = 12, KINDS = new Set(['decidirObra']);
  const FIM = { ponte: 'poupar', moinho: 'poupar', cais: 'poupar', casacomercio: 'poupar', muro: 'proteger', torre: 'proteger', praca: 'ligar', templo: 'formas' };
  const FRASE = { poupar: 'poupar caminho e trabalho', proteger: 'proteger', ligar: 'juntar gente', formas: 'enriquecer a vida do lugar' }, NOME = { ponte: 'uma ponte', moinho: 'um moinho', cais: 'um cais', casacomercio: 'uma casa de comércio', muro: 'um muro', torre: 'uma torre', praca: 'uma praça', templo: 'um templo' };
  const CTX = new WeakMap(); // os valores com que cada um decidiu da última vez; fora do estado, não vai para cópia nem arquivo
  const on = s => s.cfg.contaLarga !== 0 && Valor.on(s) && s.cfg.valorColetiva !== 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x)), conta = (s, k, n = 1) => { const t = s.tot ??= {}; t[k] = (t[k] || 0) + n };
  const livro = s => s.contaLarga ??= { ideias: [], n: 0 };
  const viva = (s, i) => i && !i.fim && s.frame - (i.passou || i.f) < (i.passou ? 20 : VALE) * FPM && s.all[i.por] && !s.all[i.por].dead;
  // Quanto pesa em 'a' o ganho que 'b' disse ter: solidariedade, confiança, e se é dos seus.
  function pesa(s, a, id) { const b = s.all[id]; if (!b || b.dead || b === a) return 0; const seu = b.cave === a.cave || Life.kin(a, b) ? 1 : a.group >= 0 && a.group === b.group ? .7 : .7 * (a.moralVec?.equality ?? a.cul?.[3] ?? .5); return (a.solidarity ?? .5) * Social.rel(a, id) * seu }
  const outros = (s, a, i) => { let v = 0; for (const [id, r] of i.ouvi) if (r.v > 0) v += pesa(s, a, id) * r.v; return v };
  const ajudam = (s, i) => { let n = 0; for (const [id, r] of i.ouvi) if (r.ajuda && s.all[id] && !s.all[id].dead) n += i.passou ? .8 : .4; return n };

  // ---------- Propor (gancho em Works.proposeFound) ----------
  // avalia(B, ajudaExtra) é a conta de sempre: devolve quanto vale começar. Devolve a conta que decide.
  function proposta(s, a, task, B, avalia) {
    if (!on(s) || !FIM[task.design]) return null; const at = task.at || task.site, L = livro(s), e = avalia(B, 0);
    let i = L.ideias.find(i => viva(s, i) && i.por === a.id && i.tipo === task.design && dist(i, at) < 260);
    if (!i) { if (a.largaDescanso?.[task.design] > s.frame) return e; i = { id: ++L.n, tipo: task.design, por: a.id, x: at.x, y: at.y, site: at, f: s.frame, ouvi: new Map(), estreita: e, larga: e, B }; L.ideias.push(i); conta(s, 'largaIdeia') }
    i.B = B; i.estreita = Math.max(i.estreita, e); i.agoraE = e; const l = avalia(B + outros(s, a, i), ajudam(s, i)); i.larga = Math.max(i.larga, l); i.agoraL = l; a.ideiaObra = i;
    if (e > 0) return e; return i.passou ? l : e; // sem o acordo dos atingidos, quem propõe só age pela conta estreita
  }
  // Quem começou a obra leva para ela o que ouviu.
  function comecou(s, a, w) {
    if (!on(s)) return; const i = livro(s).ideias.find(i => viva(s, i) && i.por === a.id && i.tipo === w.type); if (!i) return; i.fim = i.agoraE > 0 ? 'estreita' : i.passou ? 'larga' : 'outro motivo'; conta(s, { larga: 'largaPassou', estreita: 'largaEstreita', 'outro motivo': 'largaOutro' }[i.fim]); // outro motivo: fé, objetivo, costume
    if (i.passou) w.larga = { ideia: i.id, sim: i.sim, ambito: i.ambito, ouvi: new Map(i.ouvi), por: a.id }; i.obra = w.uid;
    if (i.fim === 'larga') s.emit('rule', a.id, 'Para ' + a.name + ' sozinho, ' + NOME[i.tipo] + ' não compensava. Começou porque ' + [...i.ouvi.values()].filter(r => r.v > 0).length + ' pessoas disseram que ganhariam.', 1, w.x, w.y);
  }
  // Quem votou sim trabalha pensando também nos que ganham; conta ainda com os outros que prometeram.
  const extra = (s, a, w) => w.larga && on(s) && w.larga.sim.includes(a.id) ? outros(s, a, w.larga) : 0;
  const ajuda = (s, a, w) => w?.larga && on(s) ? .5 * w.larga.sim.filter(id => id !== a.id && s.all[id] && !s.all[id].dead).length : 0;

  // ---------- Conversar ----------
  function conversa(s, a, b) {
    if (!on(s) || a.dead || b.dead || !a.adult || !b.adult || Lang.intel(a, b) < .35) return;
    for (const [x, y] of [[a, b], [b, a]]) {
      const i = x.ideiaObra; if (viva(s, i) && i.por === x.id) {
        const j = y.ideiaObra; if (viva(s, j) && j.por === y.id && j !== i && j.tipo === i.tipo && !i.passou && !j.passou && dist(i, j) < 260 && (i.ouvi.size > j.ouvi.size || i.ouvi.size === j.ouvi.size && i.id < j.id)) junta(s, i, j, y);
        const r = Social.rel(x, y.id) >= .25 && Social.rel(y, x.id) >= .25 && pensa(s, y, i); if (r) ouve(s, i, y.id, r); // responde na hora, com o que sabe da própria vida
        for (const [id, r] of y.largaLeva?.get(i.id) || []) ouve(s, i, id, r); y.largaLeva?.delete(i.id); portaEmPorta(s, x, i); continue;
      }
      // Quem prometeu ajudar espalha a ideia e depois leva as respostas a quem a teve.
      for (const [id, r] of x.largaPensou || []) { if (!r.ajuda || r.i.por === y.id || !viva(s, r.i)) continue; const q = Social.rel(y, x.id) >= .25 && pensa(s, y, r.i); if (!q) continue; const L = x.largaLeva ??= new Map(); if (!L.has(id)) L.set(id, new Map()); L.get(id).set(y.id, q); if (L.size > 4) L.delete(L.keys().next().value) }
    }
  }
  // Acordo sem reunião: de porta em porta, quando mais da metade dos que ganham já disse que ajuda e a conta larga fecha.
  function portaEmPorta(s, a, i) {
    if (i.passou || i.agoraE > 0 || !(i.agoraL > 0)) return; const A = atingidos(s, i), sim = [a.id, ...[...i.ouvi].filter(([id, r]) => r.ajuda && s.all[id] && !s.all[id].dead).map(([id]) => id)]; if (sim.length < 2 || sim.length <= A.length / 2) return;
    i.passou = s.frame; i.sim = sim; i.votos = A.length; i.porta = true; i.ambito = ambito(A); conta(s, 'largaPorta'); conta(s, 'largaEm_' + i.ambito); anuncia(s, a, i);
  }
  const anuncia = (s, a, i) => s.emit('rule', a.id, a.name + ' e mais ' + (i.sim.length - 1) + ' decidiram fazer ' + NOME[i.tipo] + ' para ' + FRASE[FIM[i.tipo]] + '.', 1, a.x, a.y);
  function ouve(s, i, id, r) { if (id === i.por || i.ouvi.get(id)?.f >= r.f) return; if (!i.ouvi.has(id)) conta(s, 'largaResposta'); i.ouvi.set(id, { v: r.v, ajuda: r.ajuda, f: r.f }) }
  // Duas pessoas com a mesma ideia para o mesmo lugar: fica a que mais gente ouviu, e a outra vira apoio.
  function junta(s, i, j, y) { for (const [id, r] of j.ouvi) ouve(s, i, id, r); j.fim = 'juntou-se a outra'; conta(s, 'largaJuntou'); y.ideiaObra = null; (y.largaPensou ??= new Map()).set(i.id, { i, v: j.B, sente: j.B, ajuda: true, f: s.frame }); ouve(s, i, y.id, { v: j.B, ajuda: true, f: s.frame }) }
  // Pensar no próprio caso: a mesma conta que faria se a ideia fosse sua, com os valores da última vez em que decidiu algo.
  function pensa(s, a, i) {
    const P = a.largaPensou ??= new Map(), r0 = P.get(i.id); if (r0 && s.frame - r0.f < 4 * FPM) return r0; const ctx = CTX.get(a); if (!ctx) return null;
    const v = Math.max(0, Works.pub(s, a, i.tipo, i.site, ctx)) || 0, soli = a.solidarity ?? .5, ajuda = v > .15 && soli > .35 || v > 1.2, enfeita = !ajuda && v > .05 && soli < .35 && (a.strategy?.fraud ?? 0) > .5; if (enfeita) conta(s, 'largaExagero');
    const r = { i, v: enfeita ? v * 2 : v, ajuda, f: s.frame, sente: v }; P.delete(i.id); P.set(i.id, r); if (P.size > 12) P.delete(P.keys().next().value); conta(s, 'largaPensou'); return r;
  }
  function options(s, a, ctx) {
    if (!on(s) || !a.adult) return;
    CTX.set(a, ctx);
    const i = a.ideiaObra; if (!viva(s, i) || i.por !== a.id || i.passou || i.agoraE > 0 || !(i.agoraL > -.6) || (i.votouEm ?? -1e9) > s.frame - 3 * FPM) return;
    const A = atingidos(s, i); if (A.length < 2) return; const perto = A.filter(b => b !== a && !b.dentro && b.task?.kind !== 'sleep' && dist(a, b) < 220); if (perto.length < Math.max(1, (A.length - 1) * .4)) return;
    // Chamar vale o que a obra deixaria a mais para quem propõe, se a reunião der certo.
    ctx.consider({ kind: 'decidirObra', site: { x: a.x, y: a.y, kind: 'spot', uid: 'obra-' + i.id }, ideia: i.id, t: .15 + .03 * perto.length }, Math.max(i.agoraL, .5 * i.B + .5 * outros(s, a, i)) - ctx.work(.15 + .03 * perto.length));
  }

  // ---------- Decidir ----------
  const atingidos = (s, i) => [s.all[i.por], ...[...i.ouvi].filter(([, r]) => r.v > .1).map(([id]) => s.all[id])].filter(b => b && !b.dead);
  function ambito(A) { if (A.every(b => b.cave === A[0].cave)) return 'abrigo'; return A[0].group >= 0 && A.every(b => b.group === A[0].group) ? 'grupo' : 'atingidos' }
  function finish(s, a, t) {
    const i = livro(s).ideias.find(i => i.id === t.ideia); if (!on(s) || !viva(s, i) || i.passou) return 0; i.votouEm = s.frame; const A = atingidos(s, i), P = A.filter(b => b === a || !b.dentro && dist(a, b) < 260 && Lang.intel(a, b) >= .35); if (P.length < 2) { a.detail = 'Chamou, mas ninguém ficou para ouvir.'; return 0 }
    // Cada um pesa o próprio ganho, o dos outros que ouviu ali, e a parte do trabalho que lhe caberia.
    const D = Works.DESIGNS[i.tipo], horas = D.h + Object.values(D.cost).reduce((v, n) => v + n * .15, 0), parte = horas / Math.max(1, P.length), sim = []; let nao = 0;
    for (const b of P) { const meu = b === a ? i.B : b.largaPensou?.get(i.id)?.sente ?? 0, dosOutros = [...i.ouvi].reduce((v, [id, r]) => v + pesa(s, b, id) * r.v, 0) + (b === a ? 0 : pesa(s, b, a.id) * i.B); if (meu * 1.2 + dosOutros * .6 > parte * .45 * (1.1 - .3 * (b.solidarity ?? .5))) sim.push(b.id); else nao++ }
    i.ambito = ambito(A); i.sim = sim; i.nao = nao; i.votos = P.length; conta(s, 'largaVoto'); conta(s, 'largaEm_' + i.ambito);
    if (sim.includes(a.id) && sim.length > P.length / 2) { i.passou = s.frame; for (const id of sim) { const r = i.ouvi.get(id); if (r) r.ajuda = true } conta(s, 'largaAcordo'); anuncia(s, a, i); a.detail = 'Combinou a obra com quem ganha com ela.'; return 1 }
    i.fim = 'recusada'; (a.largaDescanso ??= {})[i.tipo] = s.frame + 10 * FPM; conta(s, 'largaVotoContra'); a.detail = 'Os outros não quiseram a obra.'; return 0;
  }
  const label = () => ['Combinando uma obra', 'talk'];
  function minute(s) {
    if (!on(s) || !s.contaLarga) return; const L = s.contaLarga;
    for (const i of L.ideias) if (!i.fim && !viva(s, i)) { i.fim = i.passou ? 'combinada e não começada' : i.larga > 0 ? 'faltou acordo' : 'recusada nas duas'; if (i.fim === 'recusada nas duas') conta(s, 'largaNenhuma'); else conta(s, 'largaSemAcordo') }
    if (L.ideias.length > 40) L.ideias.splice(0, L.ideias.length - 40);
  }

  // ---------- Mostrar ----------
  const num = x => (Math.round(x * 10) / 10).toString().replace('.', ',').replace('-', '−'), ONDE = { abrigo: 'só o abrigo', grupo: 'o grupo', atingidos: 'os atingidos, de mais de um grupo' };
  function ler(s) {
    return (s.contaLarga?.ideias || []).filter(i => i.ouvi.size || i.fim).slice(-8).reverse().map(i => { const w = s.works.find(w => w.uid === i.obra), G = [...i.ouvi.values()].filter(r => r.v > 0).length, pagou = w ? [...w.builders.keys()] : [], carona = w ? [...i.ouvi].filter(([id, r]) => r.v > 0 && !w.builders.has(id)).length : 0;
      return { obra: NOME[i.tipo], fim: FRASE[FIM[i.tipo]], quem: s.all[i.por]?.name || '?', estreita: i.estreita, larga: i.larga, ganham: G, ouviu: i.ouvi.size, onde: i.ambito ? ONDE[i.ambito] : null, porta: !!i.porta, voto: i.votos ? i.sim.length + ' de ' + i.votos : null, deu: w ? w.done ? 'pronta' : 'em obra' : i.fim || (i.passou ? 'combinada' : 'em conversa'), pagaram: pagou.length, carona } });
  }
  function painel(s, { help, safe }) {
    if (!on(s)) return ''; const L = ler(s); if (!L.length) return ''; const Maiu = t => t[0].toUpperCase() + t.slice(1), v = x => x > 0 ? 'compensa' : 'não compensa';
    return `<section class="an-block an-gap"><h3>Obras que servem a quem não pagou</h3>${help('Quem propõe pesa primeiro só o próprio ganho (conta estreita). Depois soma o que os outros disseram que ganhariam (conta larga). Se só a larga compensa, os atingidos votam. São as últimas ideias, não todas.')}
      <table><tr><th>Ideia</th><th>Para quê</th><th>Só para quem propôs</th><th>Somando os outros</th><th>Quem decidiu</th><th>Deu em</th></tr>${L.map(x => `<tr><td>${safe(Maiu(x.obra))}, de ${safe(x.quem)}</td><td>${safe(x.fim)}</td><td>${v(x.estreita)}</td><td>${v(x.larga)}<br><small>${x.ganham} de ${x.ouviu} ganhariam</small></td><td>${x.voto ? safe(x.onde) + '<br><small>' + x.voto + ' a favor' + (x.porta ? ', de porta em porta' : ', em reunião') + '</small>' : '–'}</td><td>${safe(x.deu)}${x.carona && x.pagaram ? '<br><small>' + x.pagaram + ' trabalharam, ' + x.carona + ' só ganham</small>' : ''}</td></tr>`).join('')}</table></section>`;
  }
  const summary = s => { const t = s.tot || {}; return { ideias: t.largaIdeia || 0, pensaram: t.largaPensou || 0, respostas: t.largaResposta || 0, votos: t.largaVoto || 0, acordos: t.largaAcordo || 0, portaEmPorta: t.largaPorta || 0, votoContra: t.largaVotoContra || 0, porEstreita: t.largaEstreita || 0, soPorLarga: t.largaPassou || 0, outroMotivo: t.largaOutro || 0, juntaram: t.largaJuntou || 0, nenhuma: t.largaNenhuma || 0, semAcordo: t.largaSemAcordo || 0, exageros: t.largaExagero || 0 } };
  return { on, KINDS, proposta, comecou, extra, ajuda, conversa, options, finish, label, minute, painel, ler, summary, outros, FIM };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'ContaLarga', ordem: 231, mod: ContaLarga });
