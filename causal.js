/* Dano indireto e memória de causa e efeito (SPEC Custos Indiretos, Eixos I, II e IV; RE-10A, Issue #383). Quem está a até 150 px de um dano vê a causa:
   'lavoura' (colheita ou fogo que leva a plantação de outro), 'solo' (bicho revirando roça sem cerca) e 'pesca' (cardume levado abaixo do limiar).
   A correlação NÃO vem pronta: a testemunha só guarda a causa como pendente. Se depois sente o efeito (fome, para lavoura e solo; o cardume sumir, para pesca)
   antes de 20 min, a.causalMatrix['causa>efeito'] sobe (+.25·(1−atual)); se o prazo passa sem efeito, desce (+.25·(0−atual)). A matriz esquece .2%/min e tem teto.
   Quando há infrator, a testemunha piora a reputação dele (Social.observe, que a fofoca já espalha: denúncia pública) e guarda rancor proporcional ao quanto
   aquilo a afeta (dono/parente/mesmo grupo, ou usa aquele cardume). Punir fica mais barato porque o rancor existe; o risco de reação continua.
   Medidas: Causal.summary(s), s.tot.causaVista / causaConfirmada / causaNegada. cfg.causal=0 desliga. */
const Causal = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120,R=150,TTL=20*FPM,MAXKEYS=8,MAXPEND=6;
  const EFEITO={lavoura:'fome',solo:'fome',pesca:'sumico'};
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const faminto=(s,a)=>a.energy<35||s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock)<1;
  function update(a,key,target){
    const M=a.causalMatrix??={},v=M[key]||0;
    if(!(key in M)&&Object.keys(M).length>=MAXKEYS)return;
    M[key]=v+.25*(target-v);
  }
  function see(s,w,kind,ref){
    const P=w.causalPend??=[];
    if(P.some(p=>p.k===kind&&p.ref===ref))return false;
    // Quem já sente o efeito não aprende nada com a coincidência: a causa precisa vir antes.
    if(EFEITO[kind]==='fome'&&faminto(s,w))return false;
    P.push({k:kind,ref,t:s.frame});if(P.length>MAXPEND)P.shift();tally(s,'causaVista');return true;
  }
  function near(s,x,y,skip){return s.agents.filter(w=>!w.dead&&w.adult&&w!==skip&&hypot(w.x-x,w.y-y)<=R)}
  // Dano com lugar (lavoura, solo). offender pode ser nulo (bicho); victim é o dono.
  function harm(s,kind,offender,victim,x,y){
    if(s.cfg.causal===0)return;
    if(offender&&victim&&(offender===victim||offender.group>=0&&offender.group===victim.group||Life.kin(offender,victim)))return;
    const ref=Math.round(x/24)+':'+Math.round(y/24);
    for(const w of near(s,x,y,offender)){
      if(!see(s,w,kind,ref)||!offender)continue;
      const afeta=victim&&(w===victim||w.group>=0&&w.group===victim.group||Life.kin(w,victim));
      if(typeof Social!=='undefined'){Social.observe(s,w,offender.id,false,afeta?.8:.35);Social.grudge(w,offender.id,afeta?.4:.1);tally(s,'causaRancor')}
    }
  }
  function fish(s){
    const seen=s.causalFish??=new Map();
    for(const d of s.world.deposits||[]){
      if(d.res!=='p'||!d.allee)continue;
      const prev=seen.get(d.uid)??d.stock;seen.set(d.uid,d.stock);
      const lim=d.allee*d.max*1.5;
      if(d.stock>=prev||d.stock>lim)continue;
      const off=s.agents.find(a=>!a.dead&&a.task?.site?.uid===d.uid);if(!off)continue;
      for(const w of near(s,d.x,d.y,off)){
        if(!see(s,w,'pesca',d.uid))continue;
        const usa=(w.usage?.get(d.uid)||0)>.3;
        if(typeof Social!=='undefined'){Social.observe(s,w,off.id,false,usa?.7:.3);Social.grudge(w,off.id,usa?.3:.1);tally(s,'causaRancor')}
      }
    }
  }
  function init(s){}
  function minute(s){
    if(s.cfg.causal===0)return;
    fish(s);
    if(s.tick%5)return;
    for(const a of s.agents){
      if(a.dead||!a.adult)continue;
      if(a.causalMatrix)for(const k in a.causalMatrix)a.causalMatrix[k]*=.99;
      const P=a.causalPend;if(!P?.length)continue;
      a.causalPend=P.filter(p=>{
        const ef=EFEITO[p.k];
        const aconteceu=ef==='fome'?faminto(s,a):(()=>{const d=(s.world.deposits||[]).find(d=>d.uid===p.ref);return !d||d.extinct||d.stock<d.allee*d.max*.5})();
        if(aconteceu){update(a,p.k+'>'+ef,1);tally(s,'causaConfirmada');return false}
        if(s.frame-p.t>TTL){update(a,p.k+'>'+ef,0);tally(s,'causaNegada');return false}
        return true;
      });
    }
  }
  function summary(s){
    const t=s.tot||{},keys={};
    for(const a of s.agents){if(a.dead||!a.causalMatrix)continue;for(const [k,v] of Object.entries(a.causalMatrix))if(v>.3)keys[k]=(keys[k]||0)+1}
    return {vistas:t.causaVista||0,confirmadas:t.causaConfirmada||0,negadas:t.causaNegada||0,rancores:t.causaRancor||0,quemAcredita:keys};
  }
  return {init,minute,harm,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Causal',ordem:270,mod:Causal});