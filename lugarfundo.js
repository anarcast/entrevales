/* lugarfundo.js — Quem está há mais tempo no fundo pode recusar sozinho, e o lugar pode passar adiante (OR-22, #760; complementa pertencer.js).
   Duas regras que os de dentro votam, cada uma por si:
   RECUSAR SOZINHO  quem está dentro há 10 min ou mais, e desconfia de quem pede, diz não por todos. Querem-na os antigos e quem aceita mando; não a quer
                    quem é solidário. ESPELHO: quem recusa responde por isso. Se por três vezes seguidas barra alguém que a maioria aceitaria, a regra cai.
   PASSAR O LUGAR   quando alguém de dentro morre, o filho adulto ou a pessoa mais próxima entra sem pedir. ESPELHO: recebe a conta inteira do morto no
                    fundo, o que ele tinha a tirar e também o que devia. Só vale para quem mora perto do fundo. Querem-na os que têm a quem deixar.
   Sem s.rng. Nenhum bem muda de lugar: só o voto e a conta. cfg.lugarFundo=0 desliga. Medidas: s.tot.lugar_*. */
var LugarFundo = (() => {
  'use strict';
  const { min } = Math, FPM = 120, ANTIGO = 10 * FPM, LONGE = 560;
  const on = s => s.cfg.lugarFundo !== 0, tally = (s, k) => { const t = s.tot ??= {}; t['lugar_' + k] = (t['lugar_' + k] || 0) + 1 };
  const antigo = (s, P, a) => s.frame - (P.desde?.get(a.id) ?? s.frame) >= ANTIGO;
  function herdeiro(s, f, a) {
    const perto = b => b && !b.dead && b.adult && b.cave && s.world.reach(b.cave, f) < LONGE;
    const filho = (a.kids || []).map(id => s.all[id]).filter(perto).sort((x, y) => y.age - x.age)[0]; if (filho) return filho;
    let h = null, v = .3; for (const [id, w] of a.ties || []) if (w > v && perto(s.all[id])) { v = w; h = s.all[id] } return h;
  }
  // Uma vez por minuto: desde quando cada um está dentro, e o lugar de quem morreu.
  function marca(s, f, P, diz) {
    if (!on(s)) return; const D = P.desde ??= new Map(); for (const id of P.dentro) if (!D.has(id)) D.set(id, s.frame);
    for (const id of [...D.keys()]) {
      if (!P.dentro.has(id)) { D.delete(id); continue } const a = s.all?.[id]; if (!a?.dead) continue;
      P.dentro.delete(id); D.delete(id); if (!P.passa) continue; const h = herdeiro(s, f, a); if (!h) continue;
      const q = f.contas?.get(id); if (q) { const n = f.contas.get(h.id) ?? { in: 0, out: 0, balance: 0, ration: 0 }; n.balance += q.balance; q.balance = 0; f.contas.set(h.id, n) }
      if (!P.dentro.has(h.id)) { P.dentro.add(h.id); P.pedidos.delete(h.id); if (h.entrada?.f === f.id) h.entrada = null } tally(s, 'passou'); diz(s, f, h.name + ' ficou com o lugar e a conta de ' + a.name + '.', h);
    }
  }
  const querVeto = (s, P, a) => (antigo(s, P, a) ? .35 : -.1) + .4 * ((a.cul?.[4] ?? .5) - .5) - .6 * ((a.solidarity ?? .5) - .5) > .15;
  const querPassar = (s, f, a) => (herdeiro(s, f, a) ? .3 : -.2) + .3 * ((a.solidarity ?? .5) - .5) + ((f.contas?.get(a.id)?.balance || 0) > .3 ? .1 : 0) > .2;
  function vota(s, f, P, dentro, diz) {
    if (!on(s) || dentro.length < 4) return; const passa = dentro.filter(a => querPassar(s, f, a)).length, veto = P.regra === 'aceito' ? dentro.filter(a => querVeto(s, P, a)).length : 0;
    if (passa * 2 > dentro.length !== !!P.passa) { P.passa = !P.passa; tally(s, P.passa ? 'passaSim' : 'passaNao'); diz(s, f, P.passa ? 'quem morrer deixa o lugar, e a conta, a um filho ou a quem for mais próximo (' + passa + ' de ' + dentro.length + ').' : 'o lugar de quem morre não passa mais a ninguém.', dentro[0]) }
    if (veto * 2 > dentro.length !== !!P.veto && !((P.semVeto || 0) > s.frame)) { P.veto = !P.veto; P.barrou = 0; tally(s, P.veto ? 'vetoSim' : 'vetoNao'); diz(s, f, P.veto ? 'quem está há mais tempo pode recusar sozinho quem pede para entrar (' + veto + ' de ' + dentro.length + ').' : 'ninguém mais recusa sozinho quem pede para entrar.', dentro[0]) }
  }
  // Chamado por pertencer.js depois de contar os votos. resposta: 'aceito', 'recusado' ou 'espera'.
  function recusa(s, f, P, dentro, a, resposta, diz) {
    if (!on(s) || !P?.veto || resposta === 'recusado') return resposta;
    const b = dentro.filter(b => antigo(s, P, b) && Social.rel(b, a.id) < .35).sort((x, y) => Social.rel(x, a.id) - Social.rel(y, a.id))[0]; if (!b) { if (resposta === 'aceito') P.barrou = 0; return resposta }
    tally(s, 'recusou'); diz(s, f, b.name + ', que está há mais tempo, recusou ' + a.name + ' sozinho.', b); Social.grudge(a, b.id, .3);
    if (resposta === 'aceito') { P.barrou = (P.barrou || 0) + 1; if (P.barrou >= 3) { P.veto = false; P.barrou = 0; P.semVeto = s.frame + 2 * ANTIGO; tally(s, 'vetoCaiu'); diz(s, f, 'a maioria tirou o direito de recusar sozinho: barrou três que ela aceitaria.', dentro[0]) } }
    return 'recusado';
  }
  const summary = s => Object.fromEntries(Object.entries(s.tot || {}).filter(([k]) => k.startsWith('lugar_')));
  return { on, marca, vota, recusa, herdeiro, antigo, summary };
})();
