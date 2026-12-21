/* Moral: fundamentos, controle de parentesco e resposta a transgressoes.
   A religiao pode influenciar os valores, mas experiencia, convencoes e tribunais tambem os fazem mudar. */
const Moral=(()=>{
  'use strict';
  const {min,max,abs}=Math,clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const BASIS=['reciprocity','honor','purity','equality','obedience'];
  const AXES=[...BASIS,'kin_gender_ctrl','sanction_mode','codification'];
  const state=s=>s.moral??={list:[],tree:[],serial:0,stats:{private:0,compensation:0,public:0,court:0}};
  const distance=(a,b)=>AXES.reduce((v,k)=>v+abs(a[k]-b[k]),0)/AXES.length;
  const towards=(v,target,w)=>clamp(v+w*(target-v));
  function ensure(s,a){
    if(a.moralVec)return a.moralVec;
    const parent=s.all?.[a.mother]?.moralVec,C=a.cul||Array(6).fill(.5),strategy=a.strategy||{};
    a.moralVec=parent?{...parent}:{reciprocity:clamp(.5*(strategy.coop??.5)+.5*C[3]),honor:clamp(.5*C[4]+.5*(a.boldness??.5)),purity:clamp(.6*C[1]+.4*(a.faith??.3)),equality:clamp(.7*C[3]+.3*(strategy.coop??.5)),obedience:clamp(.6*(strategy.loyal??.5)+.4*C[2]),kin_gender_ctrl:clamp(.65*C[4]+.35*(1-C[5])),sanction_mode:clamp(.3+.25*C[2]-.2*(a.boldness??.5)),codification:.1};
    return a.moralVec;
  }
  function init(s){if(s.cfg.moralTree===0)return;state(s);for(const a of s.agents)ensure(s,a);cluster(s)}
  function meet(s,a,b){
    if(s.cfg.moralTree===0)return;
    const A=ensure(s,a),B=ensure(s,b),w=.025*Lang.intel(a,b)*(1-distance(A,B));
    for(const k of AXES){const x=A[k],y=B[k];A[k]=towards(x,y,w*(a.adult?1:2));B[k]=towards(y,x,w*(b.adult?1:2))}
  }
  function family(r){
    const act=r.clause?.act||r.kind;
    if(['avenge','defend','exclusive','endogamy','wed','wergeld'].includes(act))return 'honor';
    if(['give','deposit','fund','redistribute','quota','share','aid'].includes(act))return 'equality';
    if(['nofire','noburn','burn','ritual','rite','sacra'].includes(act))return 'purity';
    if(['raid','nosteal','noassault','assault','peace','repay','honor'].includes(act))return 'reciprocity';
    return 'obedience';
  }
  function guiltWeight(s,a,r){if(s.cfg.moralTree===0)return 1;const m=ensure(s,a);return .65+.65*m[family(r)]+.25*m.codification+.15*(a.religVec?.moralizing||0)}
  function preferCourt(s,a){return s.cfg.moralTree===0||!a||ensure(s,a).sanction_mode>=.6}
  function revengeFactor(s,a){if(s.cfg.moralTree===0)return 1;const m=ensure(s,a);return .65+.65*(1-m.sanction_mode)+.2*m.honor}
  function compensationBias(s,a){if(s.cfg.moralTree===0)return 0;const m=ensure(s,a);return .45*m.reciprocity*(.5+.5*m.sanction_mode)}
  function kinBias(s,a,exclusive,outsider){if(s.cfg.moralTree===0)return 0;return -.3*ensure(s,a).kin_gender_ctrl*((exclusive?1:0)+(outsider?.5:0))}
  // A sancao aprendida e aquela que foi realmente aplicada, nao o tipo nominal do grupo.
  function sanction(s,actor,other,kind){
    if(s.cfg.moralTree===0)return;
    const target={private:.05,compensation:.35,public:.6,court:.95}[kind];if(target==null)return;
    for(const a of [actor,other])if(a&&!a.dead){const m=ensure(s,a);m.sanction_mode=towards(m.sanction_mode,target,.08);m.codification=towards(m.codification,kind==='court'?.85:kind==='public'?.5:m.codification,.04)}
    state(s).stats[kind]++;
  }
  function cluster(s){
    const R=state(s),sets=[];
    for(const a of s.agents){if(a.dead||!a.moralVec)continue;let g=sets.find(g=>g.every(b=>distance(a.moralVec,b.moralVec)<.12));if(!g){g=[];sets.push(g)}g.push(a)}
    const old=R.list,next=[],used=new Set();
    for(const g of sets.filter(x=>x.length>=3).sort((a,b)=>b.length-a.length)){
      const count=new Map();for(const a of g)if(a.moralId!=null&&old.some(n=>n.id===a.moralId))count.set(a.moralId,(count.get(a.moralId)||0)+1);
      const origins=[...count].sort((a,b)=>b[1]-a[1]),prior=origins[0]?.[0],parents=origins.filter(x=>x[1]>=g.length*.25).slice(0,2).map(x=>x[0]);
      let node=parents.length<2&&prior!=null&&!used.has(prior)?R.tree.find(n=>n.id===prior):null;
      if(!node){node={id:R.serial++,parents:parents.length?parents:prior!=null?[prior]:[],born:s.tick};R.tree.push(node)}
      used.add(node.id);node.centroid=Object.fromEntries(AXES.map(k=>[k,g.reduce((v,a)=>v+a.moralVec[k],0)/g.length]));node.n=g.length;node.died=null;
      node.basis=BASIS.reduce((a,b)=>node.centroid[b]>node.centroid[a]?b:a);next.push({...node});for(const a of g)a.moralId=node.id;
    }
    for(const n of old)if(!next.some(x=>x.id===n.id)){const o=R.tree.find(x=>x.id===n.id);if(o)o.died=s.tick}
    for(const a of s.agents)if(a.moralVec&&!next.some(x=>x.id===a.moralId&&distance(a.moralVec,x.centroid)<.12))a.moralId=null;
    R.list=next;
  }
  function minute(s,m){
    if(s.cfg.moralTree===0)return;
    const R=state(s);
    for(const a of s.agents){
      if(a.dead)continue;const v=ensure(s,a),g=s.groups.find(g=>g.id===a.group),intern=a.reg?.intern||{};
      const rules=s.rules.filter(r=>Social.applies(r,a)),known=Object.values(intern),strength=known.reduce((n,x)=>n+x,0)/max(1,known.length);
      for(const r of rules){const k=family(r);if(intern[r.kind]>0)v[k]=towards(v[k],intern[r.kind],.003)}
      if(a.religVec){v.purity=towards(v.purity,a.religVec.eco_sacred,.004);v.equality=towards(v.equality,1-a.religVec.wealth_stance,.004)}
      const judge=g?.gov?.juizo?.holders?.some(id=>s.all[id]&&!s.all[id].dead),written=a.writing_system||s.pacts.some(p=>p.reg&&Social.sideOf(p,a));
      v.codification=towards(v.codification,written?.9:rules.length?.48:.1,.025);
      if(judge)v.sanction_mode=towards(v.sanction_mode,.85,.012);
      else if((s.pol?.blood||[]).some(d=>!d.done&&(d.killer===a.id||d.kin.includes(a.id))))v.sanction_mode=towards(v.sanction_mode,.35,.018);
      else if(a.grudge?.size)v.sanction_mode=towards(v.sanction_mode,.15,.008);
      const kinLaw=rules.some(r=>['exclusive','endogamy'].includes(r.kind));if(kinLaw)v.kin_gender_ctrl=towards(v.kin_gender_ctrl,.8,.01);
      if(a.moralId!=null&&strength>.35)Reify.bump(a,'moral:'+a.moralId,.04*strength);
    }
    if(s.tick%4===0)cluster(s);
    m.morals=R.list.length;m.moralCodified=s.agents.filter(a=>a.moralVec?.codification>.55).length;
  }
  function summary(s){const R=state(s);return {...R.stats,troncos:R.list.length,arvore:R.tree.length,reificados:s.agents.filter(a=>a.moralId!=null&&(a.instBelief?.['moral:'+a.moralId]?.s||0)>=.55).length}}
  return {init,minute,meet,cluster,guiltWeight,preferCourt,revengeFactor,compensationBias,kinBias,sanction,summary,AXES};
})();
