/* Sequelas permanentes de trauma grave. Ferida aguda e recuperação de HP
   continuam no motor; a sequela não desaparece com a cicatrização. */
const PCD=(()=>{
  'use strict';
  const {min,max,exp}=Math,FPM=120;
  const active=s=>s.cfg.sequelas!==0;
  const kind=cause=>{
    if(cause==='fogo'||cause==='queimadura')return 'fogo';
    if(cause==='lobo'||cause==='caça'||String(cause).startsWith('fera:'))return 'predador';
    if(cause==='conflito'||cause==='agressão')return 'violencia';
    if(cause==='desabamento'||cause==='barranco')return 'acidente';
    return null;
  };
  const state=s=>s.pcdStats??={pessoas:0,episodios:0,causas:{}};
  const severity=a=>a.pcd||0;
  const work=a=>1-.35*severity(a);
  const capacity=a=>1-.55*severity(a);
  const power=a=>1-.55*(a.sequela?.forca||0);
  const walk=a=>1-.65*(a.sequela?.locomocao||0);
  const skill=(a,k)=>['f','g','s','w','b','h','k'].includes(k)?1-.45*(a.sequela?.destreza||0):1;
  function hurt(s,a,damage,cause){
    const type=kind(cause);
    if(!active(s)||a.dead||a.hp<=0||!type||!(damage>0))return;
    const trauma=(a.trauma??={})[type]??={dose:0,frame:s.frame};
    // Golpes próximos e exposição prolongada ao fogo acumulam dose;
    // o trauma agudo residual decai entre episódios separados.
    trauma.dose=trauma.dose*exp(-max(0,s.frame-trauma.frame)/(3*FPM))+damage;
    trauma.frame=s.frame;
    const vulnerability=1-.25*Life.senescence(a);
    const threshold=22*(.75+.25*(a.traits?.vigor??1))*vulnerability;
    if(trauma.dose<threshold)return;
    const oldCapacity=capacity(a),oldPower=power(a);
    const p=a.sequela??={forca:0,locomocao:0,destreza:0,causas:{}};
    const level=min(.6,.15+.25*(trauma.dose/threshold-1)+.25*max(0,1-a.hp/70));
    trauma.dose=max(0,trauma.dose-threshold);
    const weights=type==='fogo'?[.55,.45,1]:type==='predador'?[.65,1,.6]:type==='acidente'?[1,.8,.7]:[.9,.75,.8];
    const keys=['forca','locomocao','destreza'];
    for(let i=0;i<keys.length;i++){const k=keys[i];p[k]=min(.9,1-(1-p[k])*(1-level*weights[i]))}
    const prior=severity(a);
    a.pcd=max(p.forca,p.locomocao,p.destreza);
    p.causas[type]=(p.causas[type]||0)+1;
    a.capacity*=capacity(a)/oldCapacity;
    a.strength*=power(a)/oldPower;
    const st=state(s);if(prior===0)st.pessoas++;
    st.episodios++;st.causas[type]=(st.causas[type]||0)+1;
    if(prior===0)s.emit('injury',a.id,a.name+' ficou com uma sequela duradoura após o ferimento.',1,a.x,a.y);
  }
  function summary(s){
    if(!active(s))return {};
    const live=s.agents.filter(a=>!a.dead&&severity(a)>0);
    return {...state(s),causas:{...state(s).causas},vivos:live.length,severidadeMedia:live.length?live.reduce((v,a)=>v+severity(a),0)/live.length:0};
  }
  return {hurt,work,capacity,power,walk,skill,severity,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'PCD',ordem:145,mod:PCD});