/* #806: continuidade material e memória de uma fogueira ancestral.
   A brasa é proveniência temporária, não estoque de combustível gratuito. */
const AncestralFire = (() => {
  const FPM=120,EMBER_TIME=3*FPM,EMBER_WOOD=.1;
  const KINDS=new Set(['saveancestralember']);
  const on=s=>s.cfg.fogoAncestral!==0&&s.cfg.sacra!==0&&s.cfg.sacraCirculacao!==0;
  const tally=(s,k,n=1)=>{const T=s.tot??={};T[k]=(T[k]||0)+n};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const root=(s,h)=>on(s)&&h?.ancestralRoot?(s.sacraCirculacao?.objects||[]).find(o=>!o.dead&&o.uid===h.ancestralRoot):null;
  const ancestor=(s,h)=>{const o=root(s,h);return o?.anchor===h?o:null};
  const belief=(a,o)=>a.instBelief?.['sacra:'+o.uid]?.s||0;
  function faith(s,a,h){const o=ancestor(s,h);return o?belief(a,o):0}
  function bind(s,o,h){
    h.ancestralRoot=o.uid;o.litSince=s.frame;tally(s,'ancestralBorn');
  }
  function out(s,h,natural){
    const o=ancestor(s,h);if(!o)return false;
    h.lit=false;h.fuel=0;h.ancestralEmberUntil=natural?s.frame+EMBER_TIME:0;
    return true;
  }
  function pause(s,o){
    if(o.waitingAt!=null)return false;
    if(o.litSince!=null)tally(s,'ancestralLitFrames',s.frame-o.litSince);
    o.waitingAt=s.frame;o.litSince=null;o.abalo=new Map();
    for(const a of s.agents)if(!a.dead){
      const b=belief(a,o);if(b>0)o.abalo.set(a.id,{sat:Math.min(a.sat,8*b),danger:Math.max(0,Math.min(1-(a.danger||0),.15*b))});
    }
    tally(s,'ancestralOut');return true;
  }
  function forgotten(s,o){
    return o.waitingAt!=null&&s.frame-o.waitingAt>=EMBER_TIME&&
      !s.agents.some(a=>!a.dead&&belief(a,o)>=.02);
  }
  function carried(s,a){
    const e=a.ancestralEmber;
    return e&&e.until>s.frame&&(s.sacraCirculacao?.objects||[]).some(o=>!o.dead&&o.uid===e.root)?e.root:null;
  }
  function donor(s,a,h){
    if(carried(s,a))return carried(s,a);
    const x=(s.hearths||[]).find(k=>k!==h&&k.lit&&!k.dead&&root(s,k)&&dist(a,k)<100&&dist(h,k)<120);
    return x?.ancestralRoot||null;
  }
  function canRestore(s,a,h){
    const o=ancestor(s,h);
    if(!o||h.lit||(s.fires||[]).some(f=>dist(f,h)<24))return false;
    if(h.ancestralEmberUntil>s.frame||carried(s,a)===o.uid)return true;
    return (s.hearths||[]).some(k=>k!==h&&!k.dead&&k.lit&&k.ancestralRoot===o.uid&&dist(k,h)<120&&dist(a,k)<100);
  }
  function inherit(s,a,h){
    if(!on(s)||ancestor(s,h))return;
    const source=donor(s,a,h);
    if(source)h.ancestralRoot=source;else delete h.ancestralRoot;
  }
  function wood(s,h,n){if(ancestor(s,h))tally(s,'ancestralWood',n)}
  function fed(s,h,n){if(ancestor(s,h)){tally(s,'ancestralFed');wood(s,h,n)}}
  function restored(s,a,h){
    const o=ancestor(s,h);if(!o)return;
    h.ancestralEmberUntil=0;
    if(o.waitingAt==null)return;
    o.waitingAt=null;o.litSince=s.frame;tally(s,'ancestralRelit');
    s.emit('build',a.id,a.name+' reacendeu a fogueira ancestral com sua linhagem de brasas.',1,h.x,h.y);
  }
  function recover(s,o){
    if(o.waitingAt!=null||!o.abalo)return;
    for(const [id,m] of o.abalo){
      const a=s.all[id];if(!a||a.dead){o.abalo.delete(id);continue}
      if(dist(a,o)>90)continue;
      a.sat=Math.min(100,a.sat+.5*m.sat);a.danger=Math.max(0,(a.danger||0)-.5*m.danger);
      Reify.bump(a,'sacra:'+o.uid,.15);o.abalo.delete(id);
    }
  }
  function options(s,a,ctx){
    if(!on(s)||s.cfg.fogueiras===0||!a.adult||a.pregnant||carried(s,a)||CavernaUso.available(a,'w')<EMBER_WOOD)return;
    for(const h of s.hearths||[]){
      const o=root(s,h);if(!o||!h.lit||h.dead||dist(a,h)>400)continue;
      const b=belief(a,o);if(!b)continue;
      if(o.waitingAt==null&&h.fuel>EMBER_TIME/FPM+2)continue;
      const v=b*Math.max(0,a.vAvg??1)-ctx.work(.2)-ctx.travel(h)-EMBER_WOOD*(ctx.V.w??.3);
      ctx.consider({kind:'saveancestralember',site:h,t:.2},v);
    }
  }
  function finish(s,a,t){
    const h=t.site,o=root(s,h);
    if(!on(s)||!o||!h.lit||h.dead||dist(a,h)>65||CavernaUso.available(a,'w')<EMBER_WOOD)return 0;
    const x=s.econ.use(a,'w',EMBER_WOOD);if(x<EMBER_WOOD-1e-8){s.acc.input.w+=x;return 0}
    s.acc.input.w+=x;tally(s,'ancestralWood',x);tally(s,'ancestralEmberSaved');
    a.ancestralEmber={root:o.uid,until:s.frame+EMBER_TIME};
    a.emberUntil=Math.max(a.emberUntil||0,s.frame+EMBER_TIME);
    a.detail='Guardou uma brasa da fogueira ancestral.';return 1;
  }
  return {on,root,ancestor,faith,bind,out,pause,forgotten,canRestore,inherit,wood,fed,restored,recover,options,finish,KINDS,label:()=>['Guardando brasa ancestral','fire']};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'AncestralFire',ordem:222,mod:AncestralFire});
