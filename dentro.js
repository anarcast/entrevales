/* dentro.js — Entrar na caverna (CV-4, #554; SPEC_CAVERNAS_RECURSO_E_PROFUNDIDADE §4).
   Quem faz alguma coisa numa caverna de pedra (dormir, guardar, trabalhar, visitar quem está lá) entra nela enquanto houver vaga:
   a.dentro = {caverna, nivel, desde}. Vagas: 1 na rasa, 2 com prof 2, 3 na profunda; criança de colo não conta. Abrigo de galhos (camp) não é caverna.
   Quem não coube, e quem vigia ou obra na entrada, fica na boca (a.boca = caverna): conversa com os de dentro, mas continua à vista de fora.
   Quem está dentro não é presa de fera comum, não é encontrado nem atacado por quem está fora e fica abrigado do frio.
   O urso que escolheu aquela caverna (urso-invasao.js) entra: para ele ninguém está escondido.
   Nível 0 = entrada; galeria e fundo são da CV-5 (#555). Sem sorteio. A animação é só da tela (app.js) e não toca na partida.
   cfg.dentroCaverna=0 desliga tudo: ninguém recebe a.dentro nem a.boca e nada muda.
   ADAPTADO: a spec deixa falar só com quem está no mesmo nível; com 1 vaga na rasa isso separaria casais que dormem juntos, por isso a boca. */
var Dentro = (() => {
  'use strict';
  const PERTO = 40, COLO = .2;
  const FORA = new Set(['guard', 'upgrade', 'compost', 'burn', 'fence', 'build']);
  const ATAQUE = new Set(['raid', 'assault', 'burn']);
  const on = s => s.cfg.dentroCaverna !== 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const pedra = c => c?.kind === 'cave' && !c.camp && !c.dead && !c.closed && c.status !== 'hibernating';
  const vagas = c => Math.max(1, Math.min(3, c.prof || 1));
  const colo = a => !a.adult && (a.dev?.body ?? 1) < COLO;
  const lugar = a => a.dentro?.caverna || a.boca || null;
  // Em que caverna a pessoa está agora, pela tarefa que faz. fora = só na boca.
  function onde(a) {
    if (a.dead) return null;
    const t = a.task, ja = lugar(a);
    // Store e entrega são tarefas auxiliares sem site; a entrada física mesmo
    // assim corresponde ao abrigo onde a carga vai ser deixada.
    if(a.caveAccess===1&&t?.phase==='work'){
      const target=t.kind==='store'?a.cave:t.kind==='deliver'&&t.to?.kind==='agent'?t.to.cave:null;
      if(target)return pedra(target)&&dist(a,target)<=PERTO?{c:target,fora:false}:null;
    }
    if (!t || t.phase !== 'walk' && !t.site) return ja && pedra(ja) && dist(a, ja) <= PERTO ? { c: ja, fora: !a.dentro } : null;
    if (t.phase === 'walk') return null;
    if (pedra(t.site)) return dist(a, t.site) <= PERTO ? { c: t.site, fora: FORA.has(t.kind) } : null;
    if (t.site.kind !== 'agent') return null;
    const c = lugar(t.site);
    if (!c || !pedra(c) || dist(a, c) > PERTO + 10) return null;
    return ja === c || !ATAQUE.has(t.kind) ? { c, fora: false } : null; // visita em paz entra; quem ataca só se já estava lá
  }
  const fundo = a => typeof Gruta !== 'undefined' ? Gruta.nivel(a) : 0; // quem explora passa pela entrada e não ocupa vaga de dormir (CV-5)
  // Uma vez por quadro, antes do combate e dos encontros. Quem já está dentro mantém a vaga; os outros entram na ordem da lista.
  function frame(s) {
    if (!on(s)) return;
    const cheio = new Map(), espera = [];
    for (const a of s.agents) {
      if (a.preso) { a.dentro ??= { caverna: a.preso, nivel: 0, desde: s.frame }; a.boca = null; continue } // trancado (tampa.js)
      const o = onde(a);
      if (!o) { if (a.dentro) a.dentro = null; if (a.boca) a.boca = null; continue }
      if (a.dentro?.caverna === o.c && !o.fora) { a.dentro.nivel = fundo(a); if (!colo(a) && !a.dentro.nivel) cheio.set(o.c, (cheio.get(o.c) || 0) + 1); a.boca = null }
      else espera.push(a, o);
    }
    for (let i = 0; i < espera.length; i += 2) {
      const a = espera[i], { c, fora } = espera[i + 1], n = cheio.get(c) || 0, nv = fundo(a);
      if (fora || !colo(a) && !nv && n >= vagas(c)) { a.dentro = null; a.boca = c; continue }
      if (!colo(a) && !nv) cheio.set(c, n + 1);
      a.boca = null; a.dentro = { caverna: c, nivel: nv, desde: s.frame };
      const T = s.tot ??= {}; T.dentroEntradas = (T.dentroEntradas || 0) + 1;
    }
  }
  // Fera x pessoa: escondida de todas, menos do urso que veio atrás desta caverna.
  const escondida = (a, n) => !!a.dentro && n?.caveTarget !== a.dentro.caverna;
  // Dois que não se alcançam: um dentro e o outro fora (e não na boca), ou cavernas ou níveis diferentes.
  function separados(a, b) {
    if (!a.dentro && !b.dentro) return false;
    if (a.kind === 'animal') return escondida(b, a);
    if (b.kind === 'animal') return escondida(a, b);
    if (a.dentro && b.dentro) return a.dentro.caverna !== b.dentro.caverna || a.dentro.nivel !== b.dentro.nivel;
    return a.dentro ? b.boca !== a.dentro.caverna : a.boca !== b.dentro.caverna;
  }
  const alvo = (a, o) => o.site?.kind === 'agent' && ATAQUE.has(o.kind) && separados(a, o.site);
  const gente = (s, c) => s.agents.filter(a => a.dentro?.caverna === c);
  function minute(s) {
    if (!on(s)) return;
    let n = 0; for (const a of s.agents) if (a.dentro) n++;
    if (n) { const T = s.tot ??= {}; T.dentroMinutos = (T.dentroMinutos || 0) + n }
  }
  return { on, frame, minute, separados, escondida, alvo, gente, vagas, pedra, lugar };
})();
(globalThis.EntrevalesMods ??= []).push({ nome: 'Dentro', ordem: 100, mod: Dentro });
