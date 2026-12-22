/* Línguas: cada pessoa fala um idioleto, um ponto contínuo num espaço de traços (sons, palavras, gramática).
   Não há línguas discretas no motor: "línguas" são aglomerados de idioletos próximos, reconhecidos a cada
   poucos minutos. Por isso há continuidades, zonas cinzentas e fronteiras que se movem.
   - Deriva: cada idioleto muda um pouco ao acaso; crianças aprendem com quem as cria, com pequenas diferenças.
   - Acomodação: quem conversa com quem entende aproxima seu jeito de falar (mais com laços fortes).
   - Aprendizado de outra língua: quem convive com quem não entende pode aprender aos poucos a variedade dele;
     a velocidade depende do talento de cada um e da proximidade cultural.
   - Inteligibilidade: facilita pactos, fofoca, notícias, ensino de técnicas e trocas.
   - Cultura: quem quase não se entende influencia pouco a cultura um do outro e tende a se diferenciar.
   - Árvore: um aglomerado que se divide gera línguas filhas; dois que se fundem geram uma língua mista. */
const Lang = (() => {
  'use strict';
  const {min,max,sqrt,exp,floor,abs}=Math;
  const DIM=8,FPM=120,SCALE=.13;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  function d2(u,v){let s=0;for(let i=0;i<DIM;i++){const d=u[i]-v[i];s+=d*d}return sqrt(s/DIM)}
  const near=d=>exp(-(d/SCALE)*(d/SCALE));
  // Inteligibilidade entre duas pessoas: a melhor entre a língua de cada um e as variedades aprendidas.
  function intel(a,b){
    if(!a?.lang||!b?.lang)return 1;
    let v=near(d2(a.lang,b.lang));
    for(const k of a.known||[])v=max(v,k.c*near(d2(k.v,b.lang)));
    for(const k of b.known||[])v=max(v,k.c*near(d2(k.v,a.lang)));
    return v;
  }
  // A complexidade da fala e a inteligibilidade entre falantes sao grandezas distintas.
  function level(s,a){
    const skill=clamp(a?.langLevel??a?.langSkill??s.cfg.langStartLevel??3,1,5);
    return floor(min(skill,a?.writing_system?5:4));
  }
  const IDEOLOGY_LEVEL={totemism:1,lineage:2,share:2,exchange:2,rite:3,protectSacra:3,state:4,stateDoctrine:4,publicWork:4,party:5,philosophy:5,scientific:5};
  function ideologyAllowed(s,a,kind){
    const need=IDEOLOGY_LEVEL[kind];if(!need||level(s,a)<need)return false;
    // Níveis institucionais e abstratos exigem escrita; fala articulada sozinha não os sustenta.
    if(need>=4&&!a?.writing_system)return false;
    const g=s.groups?.find(x=>x.id===a?.group),peers=g?.members.map(id=>s.all[id]).filter(b=>b&&!b.dead&&b!==a)||[];
    if(peers.length&&peers.reduce((v,b)=>v+effective(s,a,b),0)/peers.length<need)return false;
    return true;
  }
  function allowedIdeologies(s,a){return Object.keys(IDEOLOGY_LEVEL).filter(k=>ideologyAllowed(s,a,k))}
  function effective(s,a,b){
    if(s.cfg.langAdicoGate===0)return 5;
    const it=intel(a,b),bucket=it>=.8?5:it>=.6?4:it>=.35?3:it>=.15?2:1;
    return min(level(s,a),level(s,b),bucket);
  }
  function advanceSpeech(s,a,b,it,tie){
    if(s.cfg.langAdicoGate===0||a.langLevel!=null||it<.35)return;
    const skill=a.langSkill??s.cfg.langStartLevel??3;
    const model=level(s,b),cap=a.writing_system?5:4;
    a.langSkill=clamp(skill+.025*it*tie*(a.adult?1:2)*(model>skill?2:1),1,cap);
  }
  const SYL=['ta','mu','ri','ka','lo','ne','si','po','ra','ul','em','ko','ba','di','ya','we','an','ti','ga','ho','ze','qu','ma','ir'];
  function nameOf(s,v,serial){
    const taken=s.lang.taken;
    // Nomes únicos: se o nome já existiu na árvore, troca uma sílaba.
    for(let t=0;t<24;t++){
      let n='';for(let i=0;i<3;i++){const k=floor(clamp(v[i*2])*7.99)+((serial+i+(i===2?t:0))%3)*8+(i===2?t:0);n+=SYL[k%SYL.length]}
      n=n[0].toUpperCase()+n.slice(1);
      if(!taken.has(n)){taken.add(n);return n}
    }
    return 'Fala '+serial;
  }
  function init(s){
    const L=max(1,min(8,s.cfg.languages??3)),rng=s.rng;
    // Línguas iniciais aparentadas: descendem de uma protolíngua e de ramos intermediários, a distâncias variadas.
    // Umas ficam próximas (meio inteligíveis, com zona cinzenta), outras distantes.
    const proto=Array.from({length:DIM},()=>.25+.5*rng());
    const branches=Array.from({length:max(1,Math.ceil(L/2))},()=>proto.map(x=>clamp(x+(rng()-.5)*.55)));
    const centers=[];
    for(let i=0;i<L;i++){const b=branches[i%branches.length];centers.push(b.map(x=>clamp(x+(rng()-.5)*.34)))}
    s.lang={list:[],serial:0,tree:[],next:0,gray:0,innov:new Map(),taken:new Set()};
    // Línguas iniciais: grupos iniciais recebem uma língua cada; o resto, a língua da região onde mora.
    const seeds=centers.map((c,i)=>{const pool=s.agents;const x=pool[floor(i*pool.length/L+rng()*pool.length/L*.5)%pool.length];return x?.cave||{x:0,y:0}});
    for(const a of s.agents){
      let li=0;
      if(a.group>=0)li=a.group%L;
      else{let bd=Infinity;seeds.forEach((p,i)=>{const d=Math.hypot(p.x-a.cave.x,p.y-a.cave.y);if(d<bd){bd=d;li=i}})}
      a.lang=centers[li].map(x=>clamp(x+(rng()-.5)*.05));a.langId=li;
      a.known=[];a.langApt=a.langApt??(.3+1.4*rng());
      a.langSkill=clamp(s.cfg.langStartLevel??3,1,4);
    }
    for(let i=0;i<L;i++){const id=s.lang.serial++;/* ids 0..L-1 coincidem com os índices */s.lang.list.push({id,name:nameOf(s,centers[i],id),centroid:centers[i],parents:[],born:0,died:null,n:0,initial:true})}
    s.lang.tree=s.lang.list.map(x=>({...x}));
    cluster(s,{});
  }
  function fields(s,a){
    if(a.lang)return;
    // Recém-nascido: aprende com a mãe e quem cuida; pequenas diferenças desde o início.
    const m=s.all[a.mother],f=s.all[a.father];
    const base=m?.lang||f?.lang||s.agents.find(b=>b.lang)?.lang||Array(DIM).fill(.5);
    a.lang=base.map((x,i)=>clamp((f?.lang&&s.rng()<.3?(x+f.lang[i])/2:x)+(s.rng()-.5)*.02));
    a.langSkill=1;
    a.known=[];a.langApt=m?.langApt!=null?clamp(m.langApt+(s.rng()-.5)*.6,.2,1.8):.3+1.4*s.rng();
  }
  // Uma conversa: acomodação entre quem se entende, aprendizado entre quem não se entende.
  function meet(s,a,b){
    fields(s,a);fields(s,b);
    const it=intel(a,b),tie=min(2,(a.ties.get(b.id)||0)+.3);
    const sim=1-(Life.estrangement?min(1,2*Life.estrangement(a,b)):0);
    const drift=s.cfg.langDrift??1;
    advanceSpeech(s,a,b,it,tie);advanceSpeech(s,b,a,it,tie);
    for(const [x,y] of [[a,b],[b,a]]){
      if(it>.35){
        const r=.006*tie*(x.adult?1:4)*drift;
        for(let i=0;i<DIM;i++)x.lang[i]+=r*(y.lang[i]-x.lang[i]);
      }else{
        // Aprende a variedade do outro: proximidade cultural acelera.
        let k=x.known.find(k=>d2(k.v,y.lang)<.12);
        if(!k){if(x.known.length>=3){x.known.sort((p,q)=>p.c-q.c);x.known.shift()}k={v:y.lang.slice(),c:0};x.known.push(k)}
        const r=.06*x.langApt*(.4+.9*sim)*(x.adult?1:2.5)*tie;
        k.c=min(1,k.c+r*(1-k.c));
        for(let i=0;i<DIM;i++)k.v[i]+=.1*(y.lang[i]-k.v[i]);
      }
    }
    return it;
  }
  const region=a=>floor(a.cave.x/420)+','+floor(a.cave.y/420);
  function minute(s,m){
    const drift=s.cfg.langDrift??1;
    s.lang.innov??=new Map();
    const step=new Map();
    for(const a of s.agents){const k=region(a);if(!step.has(k))step.set(k,Array.from({length:DIM},()=>(s.rng()-.5)*.02*drift))}
    for(const a of s.agents){
      fields(s,a);
      for(let i=0;i<DIM;i++)a.lang[i]=clamp(a.lang[i]+(s.rng()-.5)*.012*drift);
      // Inovação local: uma mudança que surge num lugar se espalha por quem mora ali (deriva comum da vizinhança).
      const st=step.get(region(a));if(st)for(let i=0;i<DIM;i++)a.lang[i]=clamp(a.lang[i]+st[i]);
      for(const k of a.known)k.c*=.997;
      a.known=a.known.filter(k=>k.c>.05);
      // Crianças convergem para quem convive com elas.
      if(!a.adult){const c=s.all[a.mother];if(c?.lang)for(let i=0;i<DIM;i++)a.lang[i]+=.05*(c.lang[i]-a.lang[i])}
    }
    if(s.cfg.langAdicoGate!==0){
      for(const h of s.arch?.houses||[]){
        const writer=s.all[h.keeper];
        if(!h.dead&&h.regs>0&&writer&&!writer.dead&&writer.admin===h.id&&level(s,writer)>=4)writer.writing_system=true;
      }
      for(const a of s.agents)if(!a.adult){
        const mother=s.all[a.mother];
        if(mother&&!mother.dead&&level(s,mother)>level(s,a))advanceSpeech(s,a,mother,intel(a,mother),1);
      }
    }
    const levels=[0,0,0,0,0];for(const a of s.agents)levels[level(s,a)-1]++;
    s.lang.levels=levels;m.langLevels=levels;
    if(s.tick%2===0)cluster(s,m);
    m.languages=s.lang.list.length;m.langGray=s.lang.gray;
  }
  // Reconhece línguas como aglomerados de idioletos (ligação simples) e acompanha suas genealogias.
  function cluster(s,m){
    const A=s.agents.filter(a=>a.lang),n=A.length,T=.075;
    const parent=A.map((_,i)=>i),find=i=>parent[i]===i?i:(parent[i]=find(parent[i]));
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(d2(A[i].lang,A[j].lang)<T)parent[find(i)]=find(j);
    const groups=new Map();A.forEach((a,i)=>{const r=find(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(a)});
    let sets=[...groups.values()].filter(g=>g.length>=3);
    const loose=[...groups.values()].filter(g=>g.length<3).flat();
    const cent=g=>{const c=Array(DIM).fill(0);for(const a of g)for(let i=0;i<DIM;i++)c[i]+=a.lang[i]/g.length;return c};
    const prev=s.lang.list;
    const next=[];
    const claimed=new Map();
    // Cada aglomerado herda a identidade da língua anterior de que veio a maioria de seus falantes.
    const origin=g=>{const c=new Map();for(const a of g)if(a.langId!=null)c.set(a.langId,(c.get(a.langId)||0)+1);return [...c.entries()].sort((x,y)=>y[1]-x[1])};
    sets.sort((x,y)=>y.length-x.length);
    for(const g of sets){
      const o=origin(g),c=cent(g);
      const main=o[0],second=o[1];
      let L=null;
      if(main&&!claimed.has(main[0])&&prev.some(p=>p.id===main[0])){
        L={...prev.find(p=>p.id===main[0])};claimed.set(main[0],true);
        if(second&&second[1]>=g.length*.3&&prev.some(p=>p.id===second[0])){
          // Fusão: uma língua nova com dois pais.
          const id=s.lang.serial++;L={id,name:nameOf(s,c,id),centroid:c,parents:[main[0],second[0]],born:s.tick,died:null,n:0,mixed:true};
          s.lang.tree.push({...L});
          s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:null,text:'Da mistura de '+nm(s,main[0])+' e '+nm(s,second[0])+' surgiu uma nova língua: '+L.name+'.'});
        }
      }else if(main){
        const id=s.lang.serial++;L={id,name:nameOf(s,c,id),centroid:c,parents:[main[0]],born:s.tick,died:null,n:0};
        s.lang.tree.push({...L});
        s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:null,text:'O '+nm(s,main[0])+' se dividiu: '+g.length+' pessoas passaram a falar '+L.name+'.'});
      }else{
        const id=s.lang.serial++;L={id,name:nameOf(s,c,id),centroid:c,parents:[],born:s.tick,died:null,n:0};s.lang.tree.push({...L});
      }
      L.centroid=c;L.n=g.length;
      for(const a of g)a.langId=L.id;
      next.push(L);
    }
    for(const p of prev)if(!next.some(x=>x.id===p.id)){const t=s.lang.tree.find(x=>x.id===p.id);if(t&&t.died==null){t.died=s.tick;if(s.tick>0)s.events.push({tick:s.tick,frame:s.frame,type:'group',agent:null,text:'O '+p.name+' deixou de ser falado como língua própria.'})}}
    for(const L of next){const t=s.lang.tree.find(x=>x.id===L.id);if(t){t.n=L.n;t.centroid=L.centroid}}
    // Quem está solto fica na zona cinzenta, atribuído à língua mais próxima.
    let gray=0;
    for(const a of A){
      let best=null,bd=Infinity,second=Infinity;
      for(const L of next){const d=d2(a.lang,L.centroid);if(d<bd){second=bd;bd=d;best=L}else if(d<second)second=d}
      if(loose.includes(a)&&best)a.langId=best.id;
      if(second<Infinity&&near(second)>.3)gray++;
      a.langGray=second<Infinity&&near(second)>.3;
    }
    s.lang.list=next;s.lang.gray=n?gray/n:0;
  }
  const nm=(s,id)=>s.lang.tree.find(x=>x.id===id)?.name||'?';
  function nameOfAgent(s,a){return s.lang?.list.find(L=>L.id===a.langId)?.name||'—'}
  return {init,meet,minute,intel,level,effective,ideologyAllowed,allowedIdeologies,fields,nameOfAgent,d2,DIM};
})();
