/* tributo.js — Tributo e aliança defensiva entre Estados (Issue #182, um passo; SPEC §10.2 state↔state).
   Nada é regime escolhido: cada governante pesa o que lhe convém.
   - A cada 3 minutos, para cada par de Estados vivos com sedes a menos de 800 px: se a força de A (adultos que lutam entre os súditos,
     mais o governante) passa de 1,8 × a de B somada à dos aliados de B, o governante de A exige tributo.
   - O governante de B paga se o tributo de 5 períodos custa menos do que a perda esperada de resistir. A perda esperada é a chance de A
     vencer × (40% da comida dele + 30% da comida de cada súdito de B a até 400 px da sede). Pagar é passar comida do governante de B ao
     de A, como o imposto (conserva). Recusar deixa rancor entre os dois governantes, e o rancor já leva a rixa e guerra pelos caminhos
     que existem.
   - Aliança defensiva: quando dois Estados (B e C, sedes a menos de 900 px) sofrem pressão do mesmo A e juntos tiram a vantagem dele
     (A abaixo de 1,8 × B+C), os governantes se aliam. Na conta seguinte a força do aliado entra na de B, e o tributo cessa quando a
     vantagem some. A aliança se desfaz quando o Estado ou o governante morre, quando os dois entram em guerra um com o outro, ou quando
     acaba a pressão comum por 15 minutos.
   Este é o único lugar onde tributo e aliança entre Estados nascem; diplomacia.js lê estes registros para a ajuda e a anexação.
   cfg.tributo=0 desliga. Registro em s.est.tributos e s.est.aliancas. Contadores s.tot.tributoExigido, tributoPago (comida),
   tributoRecusado, aliancaFirmada, aliancaDesfeita. */
const Tributo = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120,EPS=1e-9;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const foodOf=(s,a)=>{let n=0;for(const k of s.econ.FOOD)n+=(a.stock[k]||0)+(a.cave?.stock[k]||0);return n};
  function take(s,from,to,amt){
    let left=amt,paid=0;
    for(const k of s.econ.FOOD){if(left<=EPS)break;const x=s.econ.give(from,to,k,left);paid+=x;left-=x}
    s.acc.flows.tribute+=paid;
    if(paid>EPS&&s.visualOn)s.visual('ato',{tipo:'tributo',de:from.id,em:to.id,x0:from.x,y0:from.y,x1:to.x,y1:to.y});
    return paid;
  }
  const seatDist=(A,B)=>hypot(A.seat.x-B.seat.x,A.seat.y-B.seat.y);
  const foes=(s,A,B)=>typeof Diplomacia!=='undefined'&&Diplomacia.foes(s,A,B);
  function minute(s){
    if(s.cfg.tributo===0||typeof Estado==='undefined'||s.tick%3!==0)return;
    const states=Estado.alive(s).filter(st=>st.seat&&s.all[st.ruler]&&!s.all[st.ruler].dead);
    const e=s.est;e.tributos??=[];e.aliancas??=[];
    // Desfaz alianças mortas.
    for(const al of e.aliancas){
      if(al.done)continue;
      const ok=[al.a,al.b].every(id=>states.some(st=>st.id===id&&st.ruler===al.rulers[id]));
      if(!ok||foes(s,states.find(st=>st.id===al.a),states.find(st=>st.id===al.b))||s.frame-al.pressed>15*FPM){al.done=true;tally(s,'aliancaDesfeita')}
    }
    if(states.length<2){for(const t of e.tributos)t.done=true;return}
    // Força e população por Estado.
    const P=new Map(),subs=new Map();
    for(const st of states){P.set(st.id,0);subs.set(st.id,[])}
    for(const a of s.agents){
      if(a.dead)continue;const st=Estado.stateOf(s,a);if(!st||!P.has(st.id))continue;
      subs.get(st.id).push(a);if(Life.canFight(a)&&a.adult)P.set(st.id,P.get(st.id)+(a.strength||1));
    }
    const allies=id=>e.aliancas.filter(al=>!al.done&&(al.a===id||al.b===id)).map(al=>al.a===id?al.b:al.a);
    const defP=id=>P.get(id)+allies(id).reduce((v,j)=>v+(P.get(j)||0),0);
    const pressed=new Map();
    for(const A of states)for(const B of states){
      if(A===B||seatDist(A,B)>800)continue;
      const pa=P.get(A.id),pb=defP(B.id);
      let tr=e.tributos.find(t=>!t.done&&t.from===B.id&&t.to===A.id);
      if(pa<=1.8*max(.5,pb)){if(tr){tr.done=true}continue}
      (pressed.get(B.id)??pressed.set(B.id,[]).get(B.id)).push(A.id);
      const RA=s.all[A.ruler],RB=s.all[B.ruler];
      if(!tr){
        // Exigência: o governante de B pesa pagar contra resistir.
        tally(s,'tributoExigido');
        const T=min(1.5,.15*foodOf(s,RB));
        const near=subs.get(B.id).filter(a=>hypot(a.cave.x-B.seat.x,a.cave.y-B.seat.y)<400);
        const atRisk=.4*foodOf(s,RB)+.3*near.reduce((v,a)=>v+foodOf(s,a),0);
        const pWin=pa/(pa+pb);
        if(5*T<pWin*atRisk&&T>EPS){
          tr={from:B.id,to:A.id,rulerFrom:RB.id,rulerTo:RA.id,since:s.frame,paid:0};e.tributos.push(tr);
          s.emit('rule',RB.id,RB.name+' aceitou pagar tributo a '+RA.name+' para evitar a guerra.',1,B.seat.x,B.seat.y);
        }else{
          tally(s,'tributoRecusado');
          RA.grudge.set(RB.id,(RA.grudge.get(RB.id)||0)+.5);RB.grudge.set(RA.id,(RB.grudge.get(RA.id)||0)+.5);
          s.emit('rule',RB.id,RB.name+' recusou o tributo exigido por '+RA.name+'.',1,B.seat.x,B.seat.y);
          continue;
        }
      }
      if(tr.rulerFrom!==RB.id||tr.rulerTo!==RA.id){tr.done=true;continue}
      const x=take(s,RB,RA,min(1.5,.15*foodOf(s,RB)));
      tr.paid+=x;tally(s,'tributoPago',x);
    }
    // Aliança de quem sofre a mesma pressão.
    for(const [b,As] of pressed)for(const [c,Cs] of pressed){
      if(b>=c)continue;
      const common=As.find(id=>Cs.includes(id));if(common==null)continue;
      const B=states.find(st=>st.id===b),C=states.find(st=>st.id===c);
      if(seatDist(B,C)>900||foes(s,B,C))continue;
      let al=e.aliancas.find(x=>!x.done&&((x.a===b&&x.b===c)||(x.a===c&&x.b===b)));
      if(al){al.pressed=s.frame;continue}
      if(P.get(common)>1.8*(P.get(b)+P.get(c)))continue;
      al={a:b,b:c,against:common,since:s.frame,pressed:s.frame,rulers:{[b]:B.ruler,[c]:C.ruler},done:false};e.aliancas.push(al);
      tally(s,'aliancaFirmada');
      const RB=s.all[B.ruler],RC=s.all[C.ruler];
      RB.ties?.set(RC.id,(RB.ties.get(RC.id)||0)+.3);RC.ties?.set(RB.id,(RC.ties.get(RB.id)||0)+.3);
      s.emit('pact',RB.id,RB.name+' e '+RC.name+' firmaram aliança contra a pressão de '+s.all[states.find(st=>st.id===common).ruler].name+'.',1,B.seat.x,B.seat.y);
    }
  }
  const summary=s=>{const t=s.tot||{},e=s.est||{};return {exigidos:t.tributoExigido||0,recusados:t.tributoRecusado||0,pago:t.tributoPago||0,
    tributosVivos:(e.tributos||[]).filter(x=>!x.done).length,aliancas:t.aliancaFirmada||0,aliancasVivas:(e.aliancas||[]).filter(x=>!x.done).length}};
  return {minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Tributo',ordem:100,mod:Tributo});
