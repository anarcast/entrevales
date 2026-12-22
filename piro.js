/* Wergeld pirotécnico (SPEC §26.3, Issue #67): quem causa incêndio que atinge bem alheio (social.js: fireHarm) fica com uma dívida de indenização
     para a vítima, no mesmo livro das dívidas de sangue (s.pol.blood, com fire:true), então: (1) o devedor passa a considerar a opção
     'compensate' e paga em parcelas, (2) a dívida trava a trégua entre os grupos (polity.truceDebts) até ser quitada, (3) pode virar parcelamento
     na casa de tabuletas (Registro.guaranteeBlood) e (4) vencida vira rancor e feud, como o sangue. Valor: .5 + 1,2 se foi lavoura + .02 por árvore
     do mesmo foco já queimada, de .5 a 3; focos repetidos do mesmo autor contra a mesma vítima em 5 min somam na mesma dívida. Sem número por
     regime: o valor vem do que queimou. Medidas: Piro.summary(s); cfg.wergeldFogo=0 desliga. */
const Piro = (() => {
  'use strict';
  const {min,max}=Math;
  const FPM=120;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function harm(s,by,victim,obj){
    if(s.cfg.wergeldFogo===0||!s.pol?.blood||by==null||!victim||victim.dead)return;
    const killer=s.all[by];if(!killer||killer.dead||victim.id===by)return;
    const val=min(3,max(.5,.5+(obj?.crop||obj?.kind==='plot'?1.2:0)+.02*(s.fireCount||0)));
    const open=s.pol.blood.find(b=>b.fire&&!b.done&&b.killer===by&&b.victim===victim.id&&s.frame-b.born<5*FPM);
    if(open){open.due=min(3,open.due+.4*val);tally(s,'piroSoma');return}
    s.pol.blood.push({id:++s.pol.serial,killer:by,victim:victim.id,kin:[victim.id],due:val,paid:0,until:s.frame+18*FPM,born:s.frame,group:victim.group,kgroup:killer.group,fire:true});
    tally(s,'piroDivida');tally(s,'piroValor',val);
  }
  function summary(s){
    const t=s.tot||{},r=x=>+(x||0).toFixed(2);
    const b=(s.pol?.blood||[]).filter(x=>x.fire);
    return {dividas:t.piroDivida||0,valor:r(t.piroValor),somadas:t.piroSoma||0,abertas:b.filter(x=>!x.done).length,pagas:b.filter(x=>x.done).length};
  }
  return {harm,summary};
})();