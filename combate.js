/* #444: reacao ao ataque percebido, perseguicao e decisao a cada golpe. */
const Combate = (() => {
  'use strict';
  const on = s => s.cfg.reactiveCombat !== 0;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const isAttack = t => t?.site && (t.kind === 'hunt' || t.kind === 'assault' || (t.kind === 'raid' && t.site?.kind === 'agent'));
  const species = a => Nature.SPECIES[a.species];
  const health = a => a.kind === 'animal' ? a.hp / (species(a)?.hp || 1) : a.hp / 100;
  const apart = (a, b) => !!(a.dentro || b.dentro) && Dentro.separados(a, b); // CV-4: um dentro da caverna, o outro fora
  const count = (s, name) => { const T = s.tot ??= {}; T[name] = (T[name] || 0) + 1 };
  function mark(map, victim, attacker) {
    if (!victim || victim.dead || !attacker || attacker.dead || victim === attacker) return;
    const list = map.get(victim) || [];
    if (!list.includes(attacker)) list.push(attacker);
    map.set(victim, list);
  }
  // A intencao e o movimento existentes tornam o ataque perceptivel a curta distancia.
  function frame(s) {
    if (!on(s)) return;
    const threats = s.combatThreats = new Map();
    for (const a of s.agents) {
      if (isAttack(a.task)||a.task?.kind==='burn'&&a.task.warArson&&a.task.site?.kind==='agent') mark(threats, a.task.site, a);
      else if (a.combat?.mode === 'fight') mark(threats, a.combat.opponent, a);
      if (a.recentCombatThreat?.until > s.frame) mark(threats, a, a.recentCombatThreat.attacker);
    }
    for (const n of s.world.animals) if (!n.dead && n.prey?.kind === 'agent' && n.cool <= 0) mark(threats, n.prey, n);
  }
  function noteHit(s, victim, attacker) {
    if (on(s) && victim && !victim.dead && attacker && !attacker.dead) {
      victim.recentCombatThreat = { attacker, until: s.frame + 75 };
      if (s.combatThreats) mark(s.combatThreats, victim, attacker);
    }
  }
  function threat(s, a) {
    const list = s.combatThreats?.get(a);
    if (!list?.length) return null;
    let best = null, bd = a.kind === 'animal' ? 105 : a.task?.kind === 'sleep' ? 45 : 105 + 35 * (a.traits?.attention ?? .5);
    const hit=a.recentCombatThreat;
    if(hit?.until>s.frame&&!hit.attacker.dead&&!apart(a,hit.attacker)&&dist(a,hit.attacker)<=155&&hit.attacker.combat?.mode!=='flee')return hit.attacker;
    for (const x of list) {
      if (x.dead || (x.kind === 'agent' && x.combat?.mode === 'flee') || apart(a, x)) continue;
      if(typeof ArmasDistancia!=='undefined'&&!ArmasDistancia.perceivedAttack(s,a,x))continue;
      const d = dist(a, x);
      if (d <= bd) { best = x; bd = d }
    }
    return best;
  }
  // O adversario ve porte, arma, aliados e o impacto aproximado dos golpes.
  // Somente a propria condicao fisica entra como informacao exata.
  function power(s, a, observer = null) {
    const observed=observer?.combat?.opponent===a?(observer.combat.observedDamage||0):0;
    const condition=observer?clamp(1-observed/120,.35,1):clamp(health(a),0,1);
    if (a.kind === 'animal') {
      const sp = species(a);
      return Math.max(.05, (sp?.risk || 0) * 2.6 + (sp?.predator || 0) * .6) * (.3 + .7 * condition);
    }
    const allies = s.agents.filter(b => b !== a && !b.dead && b.adult && dist(a, b) < 95 && (Life.kin(a, b) || a.group >= 0 && a.group === b.group)).length;
    const ranged=typeof ArmasDistancia!=='undefined'&&ArmasDistancia.on(s)&&a.municao?Math.max(a.municao.bow? s.econ.toolTier(a,'bow'):0,a.municao.dart?s.econ.toolTier(a,'dart'):0):0;
    return a.strength * (1 + .35 * Math.max(s.econ.toolTier(a, 'spear'),ranged) + .2 * (s.armorOf?.(a) || 0)) *
      (.25 + .75 * condition) * (observer?1:(.4 + .6 * (a.stamina ?? 100) / 100)*(.4 + .6 * a.energy / 100)) *
      (1 + .25 * Math.min(4, allies));
  }
  function able(a) {
    return Life.canFight(a) && !a.pregnant && a.hp > 25 && a.energy > 15 && (a.stamina ?? 100) > 12;
  }
  function willing(s, a, opponent, role, wounded) {
    if (!able(a)) return false;
    const ratio = power(s, a) * (typeof LutaLugar!=='undefined' && opponent.kind === 'agent' ? LutaLugar.fator(s, a, opponent) : 1) / Math.max(.05, power(s, opponent,a));
    const bold = clamp(a.boldness ?? 1, .4, 1.6);
    const threshold = role === 'defender' ? .98 - .28 * bold : (wounded ? .92 : .68) - .24 * bold;
    return ratio >= threshold + (wounded ? .12 : 0);
  }
  // Cacar bicho manso nao e luta: a fome e o cansaco pesam no rendimento, mas nao ha de que fugir. Sem isto, quem tinha
  // pouca energia fugia da propria presa, voltava a caca-la e nunca comia. cfg.cacaMansa=0 volta ao antigo.
  function harmlessPrey(s, a, opponent, role, wounded) {
    if (s.cfg.cacaMansa === 0 || role !== 'attacker' || opponent.kind !== 'animal' || wounded || !Life.canFight(a)) return false;
    const sp = species(opponent);
    return !!sp && !sp.predator && !sp.venom && !(sp.risk >= .5) && opponent.combatMode !== 'fight';
  }
  function engagement(s, a, opponent, role, t) {
    const lethal = role === 'attacker' && opponent.kind === 'agent' &&
      (t?.lethal || t?.why === 'war' || ((a.grudge?.get(opponent.id) || 0) > 2.5 && (a.boldness || 0) > .9));
    const state = { opponent, role, mode: 'fight', kind: t?.kind || (opponent.kind === 'animal' ? 'hunt' : 'assault'),
      why: t?.why || 'defense', r: t?.r, effort: t?.t || (opponent.kind === 'animal' ? .6 : .4),
      lethal: !!lethal, rounds: 0, hits:0, observedDamage:0, hp: a.hp, since: s.frame, lastContact: s.frame, contacted: dist(a, opponent) <= 130 };
    a.combat = state;
    return state;
  }
  function noteStrike(s,a,opponent,damage){
    if(!on(s)||a.combat?.opponent!==opponent||!(damage>0))return;
    const state=a.combat,attention=clamp(a.traits?.attention??.5,.1,1);
    state.hits=(state.hits||0)+1;
    state.observedDamage=(state.observedDamage||0)+damage*(.65+.5*attention);
    count(s,'combatLanded');
  }
  function avoid(s, a, target) {
    if (!on(s) || !target) return false;
    if (a.combatAvoid?.opponent === target && a.combatAvoid.until > s.frame) return true;
    // Sem forcas para lutar, nao comeca cacada perigosa nem ataque: comecaria, fugiria no primeiro passo e escolheria outro
    // alvo, parado no mesmo lugar (combatAvoid so lembra um). A folga de folego evita ir e voltar no limiar. cfg.fugaFolga=0 volta ao antigo.
    return s.cfg.fugaFolga !== 0 && (!able(a) || (a.stamina ?? 100) <= 25) && !harmlessPrey(s, a, target, 'attacker', false);
  }
  function end(s, a, replace, reason) {
    const state = a.combat;
    if (!state) return;
    if (!state.opponent.dead) a.combatAvoid = { opponent: state.opponent, until: s.frame + 120 };
    a.combat = null;
    // Escapou: a lembrança do golpe se encerra. Sem isto a ameaça valia até 155 px, o mesmo limite da fuga: ao dar o primeiro passo de
    // volta à tarefa a pessoa fugia de novo, várias vezes por segundo. Um golpe novo volta a assustar. cfg.fugaFolga=0 volta ao antigo.
    if (reason === 'combatEscaped' && s.cfg.fugaFolga !== 0 && a.recentCombatThreat?.attacker === state.opponent) a.recentCombatThreat = null;
    if ((isAttack(a.task) && a.task.site === state.opponent && !a.task.prepaid) || a.task?.kind === 'combatFlee'||a.task?.kind==='combatReposition') replace(s, a, null);
    count(s, reason);
  }
  function away(s, a, opponent) {
    const w = s.world, angle = dist(a, opponent) < 1 ? a.id * 2.4 : Math.atan2(a.y - opponent.y, a.x - opponent.x);
    let best = null, score = -Infinity;
    for (const offset of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8]) {
      const p = { x: clamp(a.x + Math.cos(angle + offset) * 145, 12, w.w - 12),
        y: clamp(a.y + Math.sin(angle + offset) * 145, 22, w.h - 12) };
      if (w.bank(p.x, p.y) < 6 || dist(a, p) < 30) continue;
      const reach = w.reach(a, p);
      if (reach > dist(a, p) * 2.5) continue;
      const v = dist(p, opponent) - .2 * reach;
      if (v > score) { best = p; score = v }
    }
    return best;
  }
  function shelter(s,a,source,replace){
    if(typeof Dentro==='undefined'||!Dentro.on(s))return false;
    const cave=(s.world.caves||[]).filter(c=>Dentro.pedra(c)&&dist(a,c)<145&&(a.cave===c||a.grutas?.has(c.uid))&&
      dist(c,source)>dist(a,source)&&Dentro.gente(s,c).length<Dentro.vagas(c)&&
      (typeof Urbano==='undefined'||Urbano.canEnter(s,a,c))).sort((x,y)=>dist(a,x)-dist(a,y))[0];
    if(!cave)return false;
    return replace(s,a,{kind:'shotShelter',site:cave,t:0,dur:55,dest:{x:cave.x,y:cave.y+8},main:true});
  }
  function flee(s, a, state, replace) {
    if (state.mode !== 'flee') {
      state.mode = 'flee'; state.retreatAt = s.frame;
      count(s, state.role === 'attacker' ? 'combatRetreats' : 'combatFlees');
    }
    if (a.task?.kind === 'combatFlee' && a.task.site === state.opponent||a.task?.kind==='shotShelter') return;
    if(state.opponent.kind==='agent'&&typeof ArmasDistancia!=='undefined'&&ArmasDistancia.equipped(s,state.opponent)&&shelter(s,a,state.opponent,replace))return;
    const dest = away(s, a, state.opponent);
    replace(s, a, { kind: 'combatFlee', site: state.opponent, t: .12, dur: dest ? 1 : 8, dest, main: true });
  }
  function strike(s, a, state, replace) {
    const opponent = state.opponent;
    const kind = opponent.kind === 'animal' ? 'hunt' : state.kind === 'raid' && state.rounds === 0 ? 'raid' : 'assault';
    const base = kind === 'hunt' ? 60 : kind === 'raid' ? 85 : 80;
    const range=typeof ArmasDistancia!=='undefined'?ArmasDistancia.range(s,a,{kind,site:opponent},base):base;
    if(typeof ArmasDistancia!=='undefined'&&ArmasDistancia.equipped(s,a)==='bow'&&opponent.kind==='agent'&&dist(a,opponent)<45&&s.frame-(state.lastReposition??-Infinity)>65){
      const angle=Math.atan2(a.y-opponent.y,a.x-opponent.x),w=s.world;
      const p={x:clamp(a.x+Math.cos(angle)*55,12,w.w-12),y:clamp(a.y+Math.sin(angle)*55,22,w.h-12)};
      if(w.bank(p.x,p.y)>6&&dist(p,opponent)>dist(a,opponent)+20&&w.reach(a,p)<100){
        state.lastReposition=s.frame;
        replace(s,a,{kind:'combatReposition',site:opponent,t:.12,dur:1,dest:p,main:true});return;
      }
    }
    const aim = { x: opponent.x, y: opponent.y };
    const dest = dist(a, opponent) <= range ? null : aim;
    const effort = kind === 'hunt' ? .6 : kind === 'raid' ? state.effort : .4;
    const assigned = replace(s, a, { kind, site: opponent, r: state.r, t: effort, dur: Math.round(30 + 36 * effort),
      why: state.why, lethal: state.lethal, dest, aim: dest ? aim : null, main: true });
    if (!assigned) { end(s, a, replace, 'combatLostTarget'); return }
    if (state.rounds) count(s, 'combatContinued');
  }
  function tick(s, a, replace) {
    if (!on(s) || a.dead || a.task?.prepaid) return;
    let state = a.combat;
    const incoming = threat(s, a);
    if(!state&&!incoming&&a.unknownShot?.until>s.frame){
      if(a.task?.kind==='shotFlee'||a.task?.kind==='shotShelter')return;
      const p=a.unknownShot;
      if(!shelter(s,a,p,replace)){const dest=away(s,a,p);replace(s,a,{kind:'shotFlee',site:null,t:0,dur:dest?1:15,dest,main:true})}
      count(s,'combatUnknownShot');return;
    }
    if (!state && isAttack(a.task)) state = engagement(s, a, a.task.site, 'attacker', a.task);
    // Uma ameaca nova interrompe trabalho, sono, conversa e entregas.
    if (incoming && (!state || (state.opponent !== incoming && state.mode !== 'flee'))) {
      state = engagement(s, a, incoming, 'defender', null);
      count(s, 'combatReactions');
      if (willing(s, a, incoming, 'defender', false)) {
        count(s, 'combatDefenses'); strike(s, a, state, replace);
      } else flee(s, a, state, replace);
      return;
    }
    if (!state) return;
    const opponent = state.opponent, distance = dist(a, opponent);
    if (opponent.dead) { end(s, a, replace, 'combatEndedDeath'); return }
    if (apart(a, opponent)) { end(s, a, replace, state.mode === 'flee' ? 'combatEscaped' : 'combatLostTarget'); return }
    if (distance <= (typeof ArmasDistancia!=='undefined'&&ArmasDistancia.on(s)?155:130)) { state.lastContact = s.frame; state.contacted = true }
    if (state.mode === 'flee') {
      if (distance > 155 || (!incoming && s.frame - state.retreatAt > 45 && distance > 100)) end(s, a, replace, 'combatEscaped');
      else if(incoming&&distance<65&&s.frame-state.retreatAt>=12&&s.frame-(state.lastReconsider??-Infinity)>=12&&willing(s,a,opponent,'defender',false)){
        state.mode='fight';state.lastReconsider=s.frame;count(s,'combatTurnedToFight');strike(s,a,state,replace);
      }else flee(s, a, state, replace);
      return;
    }
    // Depois de cada golpe, ou quando se recebe um, o risco pode mudar.
    const wounded = state.hp - a.hp > .01;
    const damageGoal=60+18*clamp((a.boldness??1)-.5,0,1);
    if (state.role === 'attacker' && state.hits>=2 && opponent.kind === 'agent' && !state.lethal && state.observedDamage>=damageGoal) {
      end(s, a, replace, 'combatEndedInjury'); return;
    }
    if (state.contacted && (distance > 240 || s.frame - state.lastContact > 115)) {
      end(s, a, replace, 'combatLostTarget'); return;
    }
    if (state.role === 'defender' && !incoming && distance > 100) { end(s, a, replace, 'combatSafe'); return }
    const reacting = opponent.kind === 'agent' ? isAttack(opponent.task)&&opponent.task.site===a : opponent.combatMode === 'fight';
    if (!able(a) && !harmlessPrey(s, a, opponent, state.role, wounded) || (wounded || reacting && (state.roundPending || state.contacted && !state.checkedReaction)) &&
        !willing(s, a, opponent, state.role, wounded)) {
      flee(s, a, state, replace); return;
    }
    if (reacting) state.checkedReaction = true;
    state.hp = a.hp;
    if ((isAttack(a.task)||a.task?.kind==='combatReposition') && a.task.site === opponent) return;
    // Mantem o intervalo normal entre golpes, sem retomar a atividade anterior no meio do combate.
    if (a.wait > 0) return;
    if (state.role === 'defender' && !incoming) { end(s, a, replace, 'combatSafe'); return }
    state.roundPending = false;
    strike(s, a, state, replace);
  }
  function after(s, a, t) {
    if (!on(s) || a.dead || !isAttack(t) || t.prepaid) return;
    const state = a.combat?.opponent === t.site ? a.combat : engagement(s, a, t.site, 'attacker', t);
    state.rounds++; state.roundPending = true;
    if (!t.shot&&t.site.kind === 'agent' && !t.site.dead && dist(a, t.site) <= (typeof ArmasDistancia!=='undefined'?ArmasDistancia.meleeRange(s,a,t,85):85)) noteHit(s, t.site, a);
    count(s, 'combatRounds');
  }
  function busy(s, a) {
    return on(s) && (!!a.combat || isAttack(a.task) || !!threat(s, a));
  }
  // A presa reage ao cacador que realmente se aproxima; uma fera sadia e ousada pode contra-atacar.
  function animal(s, n, bite) {
    if (!on(s) || n.dead || !n.wild || n.hibernating) return;
    const hunter = threat(s, n);
    if (!hunter) { if (n.combatMode) { n.combatMode = null; n.combatHunter = null } return }
    const sp = species(n), brave = (n.genes?.bold ?? .5) > .35;
    const nearbyHunters = (s.combatThreats?.get(n) || []).filter(a => !a.dead && a.combat?.mode !== 'flee' && dist(a,n) <= 105).length;
    const defend = (sp?.predator || sp?.risk >= .5) && brave && health(n) > .50 && nearbyHunters < 3;
    if (defend && n.cool <= 0) {
      n.fleeing = 0; n.tx = hunter.x; n.ty = hunter.y;
      n.combatHunter = hunter;
      if (sp.predator) n.prey = hunter;
      else if (dist(n, hunter) < 11) bite(s, s.acc, n, hunter);
      if (n.combatMode !== 'fight') { n.combatMode = 'fight'; count(s, 'combatAnimalDefenses') }
    } else {
      const angle = Math.atan2(n.y - hunter.y, n.x - hunter.x);
      n.prey = null; n.combatHunter = null;
      n.tx = clamp(n.x + Math.cos(angle) * 120, 20, s.world.w - 20);
      n.ty = clamp(n.y + Math.sin(angle) * 120, 40, s.world.h - 20);
      n.fleeing = 20;
      if (n.combatMode !== 'flee') { n.combatMode = 'flee'; count(s, 'combatAnimalFlees') }
    }
  }
  return { frame, tick, after, avoid, busy, animal, noteHit, noteStrike };
})();
