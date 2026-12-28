/* Genoma e programa de comportamento.
   Cada pessoa tem um genoma: um punhado de "hashes" em hexadecimal, um para cada tipo de informação.
     corpo         apetite, esforço, vigor, libido, talento do corpo
     aptidão       destreza em frutas, madeira, ferramentas, pedra, grãos e caça, talento para o trabalho
     temperamento  solidariedade, ousadia, curiosidade, atenção, divagação, pressa, calma, talento para acordos
     aparência     tom, estatura
     comportamento um programa: regras de 16 dígitos
   Cada campo numérico tem 3 dígitos hexadecimais (0 a 4095). Nada aqui é cultural: a cultura (a.cul) continua
   sendo aprendida. O genoma só dá o ponto de partida.

   O programa é bem simples e geral. Cada regra diz
       SE <fato> ENTÃO <ação>           (forma "se": age uma vez e espera um tempo aleatório antes de olhar de novo)
       ENQUANTO <fato> FAÇA <ação>      (forma "enquanto": empurra a ação o tempo todo em que o fato vale)
   O fato é <agregado> de <classe> em <região> <comparador> <número | % de outra classe noutra região>:
     classes  pessoas, homens, mulheres, crianças, gente do grupo, gente de fora, parentes, desafetos, animais,
              predadores, caça, animais mansos, frutíferas, árvores de madeira, plantações, terrenos com dono,
              fundos, abrigos, templos, bandeiras, bandeiras do meu grupo, jazidas, cardumes, depósitos,
              armadilhas, incêndios, obras, o que reivindico, o que o grupo reivindica, meus pactos, normas, grupos
     regiões  o vale todo, nove regiões do mapa, perto de mim, arredores, minha casa, território do grupo,
              meu fundo, um ponto do mapa
     agregados quantos, quanto (soma), existe, distância do mais próximo, parte do meu tempo passada na região,
              o mais próximo é alguém com quem tenho laço
   Ações: colher frutas, cortar madeira, extrair pedra, caçar, pescar, plantar, colher plantações, experimentar,
   fabricar, processar, retirar do fundo, vigiar, roubar, agredir, ir ao mercado, descansar, oferendas, construir,
   oferecer banquete, reivindicar para si, para o grupo, fincar bandeira, cantar o hino, repousar, replantar,
   domesticar, apagar incêndios, ir a uma região, vagar, seguir o mais próximo, fugir do mais próximo, voltar para casa.
   A ação não é executada à força: vira um empurrão no valor daquela opção, que compete com as outras.

   O programa muda devagar. Cada regra tem rigidez (dígito próprio) e peso. Regras que estavam ativas quando a vida
   melhorou ganham peso; as que coincidem com perdas perdem, e as fracas e pouco rígidas se transformam. Nas conversas,
   quem admira alguém pode copiar uma regra dele no lugar de uma das suas menos rígidas (absorção cultural).
   Na reprodução, metade dos campos de cada gene vem da mãe e metade do pai; do programa, metade das regras INICIAIS
   de cada um. Todo gene passado sofre mutações pequenas (um bit, de preferência um bit baixo). */
const Genome = (() => {
  'use strict';
  const {min,max,abs,floor,exp,sqrt,hypot}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,RULES=6,HEX='0123456789abcdef';
  const GENES={corpo:5,aptidao:7,temperamento:14,aparencia:2};
  const KINDS=new Set(['roam']);

  // ---------- Classes de coisas do mundo ----------
  const CLASSES=[
    ['pessoas',s=>s.agents],
    ['homens',s=>s.agents.filter(b=>b.adult&&b.sex==='m')],
    ['mulheres',s=>s.agents.filter(b=>b.adult&&b.sex==='f')],
    ['crianças',s=>s.agents.filter(b=>!b.adult)],
    ['gente do meu grupo',(s,a)=>a.group<0?[]:s.agents.filter(b=>b!==a&&b.group===a.group)],
    ['gente de fora',(s,a)=>s.agents.filter(b=>b!==a&&(a.group<0||b.group!==a.group))],
    ['parentes',(s,a)=>s.agents.filter(b=>b!==a&&Life.kin(a,b))],
    ['desafetos',(s,a)=>s.agents.filter(b=>(a.grudge.get(b.id)||0)>.5)],
    ['animais',s=>s.world.animals.filter(n=>!n.dead)],
    ['predadores',s=>s.world.animals.filter(n=>!n.dead&&n.wild&&Nature.SPECIES[n.species]?.risk>.3)],
    ['caça',s=>s.world.animals.filter(n=>!n.dead&&n.wild&&!(Nature.SPECIES[n.species]?.risk>.3))],
    ['animais mansos',s=>s.world.animals.filter(n=>!n.dead&&!n.wild)],
    ['frutíferas',s=>s.world.trees.filter(t=>t.type==='fruit'&&!t.removed&&!(t.regrow>0)),t=>t.stock],
    ['árvores de madeira',s=>s.world.trees.filter(t=>t.type!=='fruit'&&!t.removed&&!(t.regrow>0))],
    ['plantações',s=>s.world.cells.filter(c=>c.crop),c=>c.crop.growth],
    ['terrenos com dono',s=>s.world.cells.filter(c=>Social.owner(s,c))],
    ['fundos',s=>s.world.funds.filter(f=>f.built),f=>s0.econ.quantity(f.stock)],
    ['abrigos',s=>s.world.caves.filter(c=>c.owner&&!c.abandoned),c=>s0.econ.quantity(c.stock)],
    ['templos',s=>s.temples||[]],
    ['bandeiras',s=>(s.flags||[]).filter(f=>!f.dead)],
    ['bandeiras do meu grupo',(s,a)=>(s.flags||[]).filter(f=>!f.dead&&f.group===a.group&&a.group>=0)],
    ['jazidas',s=>s.world.rocks.filter(r=>!r.removed&&r.stock>.05),r=>r.stock],
    ['cardumes',s=>(s.world.deposits||[]).filter(d=>d.res==='p'),d=>d.stock],
    ['depósitos',s=>(s.world.deposits||[]).filter(d=>d.res!=='p'),d=>d.stock],
    ['armadilhas',s=>(s.tech?.devices||[]).filter(d=>!d.dead)],
    ['incêndios',s=>s.fires],
    ['obras',s=>(s.works||[])],
    ['coisas que reivindico',(s,a)=>[...a.claims].map(u=>s.objects.get(u)).filter(o=>o&&o.x!=null)],
    ['coisas que meu grupo reivindica',(s,a)=>a.group<0||typeof Claims==='undefined'?[]:[...s.objects.values()].filter(o=>o.gclaims?.size&&Claims.gowner(s,o)?.group===a.group)],
    ['meus pactos',(s,a)=>s.pacts.filter(p=>Social.sideOf(p,a))],
    ['normas',s=>s.rules],
    ['grupos',s=>s.groups]
  ];
  let s0=null;
  const REGIONS=['o vale todo','o noroeste','o norte','o nordeste','o oeste','o centro','o leste','o sudoeste','o sul','o sudeste',
    'perto de mim','os arredores','minha casa','o território do grupo','meu fundo','um ponto do mapa'];
  const IN=['no vale todo','no noroeste','no norte','no nordeste','no oeste','no centro','no leste','no sudoeste','no sul','no sudeste',
    'perto de mim','nos arredores','perto de casa','no território do grupo','junto ao meu fundo','num ponto do mapa'];
  const LOCATED=c=>c<29;
  const AGG=['quantos','quanto','existe','distância do mais próximo','parte do meu tempo','o mais próximo é amigo'];
  const CMP=['>','<','> % de','< % de','existe','não existe'];
  // Ações: [nome, chave de opção (tipo ou tipo:recurso), movimento?]
  const VERBS=[
    ['colher frutas','gather:f'],['cortar madeira','gather:w'],['tirar pedras do terreno','clear'],['caçar','hunt'],['pescar','extract:p'],
    ['plantar','plant'],['colher plantações','harvest'],['experimentar','tinker'],['fabricar','craft'],['processar','process'],
    ['retirar do fundo','fund'],['vigiar','guard'],['roubar','raid'],['agredir','assault'],['ir ao mercado','market'],
    ['descansar','pause'],['ir às oferendas','ritual'],['construir','build'],['oferecer banquete','feast'],['reivindicar para si','claimself'],
    ['reivindicar para o grupo','claimgroup'],['fincar bandeira','plantflag'],['cantar o hino','flagrite'],['repousar','rest'],['replantar','plantTree'],
    ['domesticar','tame'],['apagar incêndios','extinguish'],
    ['ir até','goto',1],['vagar','wander',1],['seguir o mais próximo','follow',1],['fugir do mais próximo','flee',1],['voltar para casa','home',1]
  ];

  // ---------- Hex ----------
  const rhex=(rng,n)=>{let h='';for(let i=0;i<n;i++)h+=HEX[floor(rng()*16)];return h};
  const field=(g,i)=>{const v=parseInt((g||'').substr(i*3,3),16);return Number.isFinite(v)?v/4095:.5};
  // Uma mutação pequena: inverte um bit, quase sempre um dos baixos.
  function flip(rng,g,pos,bits){
    const d=parseInt(g[pos],16),b=floor(bits*rng()**2.2)%4;
    return g.slice(0,pos)+HEX[d^(1<<b)]+g.slice(pos+1);
  }
  function mutateNum(rng,g,rate){
    // Campos de 3 dígitos: o bit invertido cai no último dígito na maioria das vezes (efeito sutil).
    for(let f=0;f*3<g.length;f++)if(rng()<(typeof rate==='function'?rate(f):rate)){const pos=f*3+2-(rng()<.15?(rng()<.3?2:1):0);g=flip(rng,g,pos,4)}
    return g;
  }
  function mutateRule(rng,h,rate){
    if(rng()>=rate)return h;
    // Os dígitos de número, peso e quantidade mudam mais que os de classe, região e verbo.
    const soft=[1,7,8,12,13],pos=rng()<.75?soft[floor(rng()*soft.length)]:floor(rng()*16);
    return flip(rng,h,pos,4);
  }
  // ---------- Regras ----------
  function decode(h,w=null){
    const d=[...h].map(c=>parseInt(c,16));
    const cls=(d[2]*16+d[3])%CLASSES.length;let agg=d[5]%AGG.length;if(!LOCATED(cls)&&(agg===3||agg===5))agg=0;
    return {hex:h,form:d[0]%2?'while':'if',rig:d[1]/15,cls,reg:d[4]%REGIONS.length,agg,
      cmp:d[6]%CMP.length,b:d[7]*16+d[8],verb:(d[9]*16+d[10])%VERBS.length,vreg:d[11]%REGIONS.length,amt:(d[12]+1)/16,
      w:w??(.25+.75*(d[13]+1)/16),cls2:d[14]%CLASSES.length,reg2:d[15]%REGIONS.length,score:0,cool:0,on:false,since:0,hits:0};
  }
  // ---------- Expressão: dos genes aos atributos ----------
  function express(s,a){
    a.genome??={};
    const G=a.genome;for(const [k,n] of Object.entries(GENES)){G[k]??='';G[k]=G[k].padEnd(n*3,'800').slice(0,n*3)}
    const u=(k,i)=>field(G[k],i);
    a.appetite=.8+.4*u('corpo',0);a.effort=.8+.4*u('corpo',1);a.libido=.5+u('corpo',3);
    a.talent={work:.6+.8*u('aptidao',6),pact:.6+.8*u('temperamento',7),body:.6+.8*u('corpo',4)};
    ['f','w','k','s','g','h'].forEach((k,i)=>{a.skill[k]=clamp(.72+.6*u('aptidao',i),.5,1.6)});
    a.solidarity=.2+1.6*u('temperamento',0);a.boldness=.3+1.2*u('temperamento',1);a.curiosity=.35+1.15*u('temperamento',2);
    a.traits={vigor:.85+.3*u('corpo',2),attention:u('temperamento',3),wander:u('temperamento',4),haste:u('temperamento',5),calm:u('temperamento',6)};
    a.behavior5D={parochialism:u('temperamento',8),inequityAlpha:2*u('temperamento',9),inequityBeta:2*u('temperamento',10),strongReciprocity:u('temperamento',11),riskAversion:u('temperamento',12),discountRate:u('temperamento',13)};
    a.look={tone:floor(u('aparencia',0)*10)%10,height:.92+.16*u('aparencia',1)};
    a.prog=[];for(let i=0;i<RULES;i++)a.prog.push(decode(G.comportamento.substr(i*16,16)));
    a.whereT=new Array(13).fill(0);a.succPrev=null;a.dBase=0;
  }
  function found(s,a){
    const rng=s.rng;
    a.genome={};for(const [k,n] of Object.entries(GENES))a.genome[k]=rhex(rng,3*n);
    a.genome.comportamento=rhex(rng,16*RULES);
    const boldness=s.cfg.profiles?.[a.profile]?.boldness;
    if(Number.isFinite(boldness)){
      const g=a.genome.temperamento,v=clamp(boldness+.14*(field(g,1)-.5));
      a.genome.temperamento=g.slice(0,3)+Math.round(v*4095).toString(16).padStart(3,'0')+g.slice(6);
    }
    if(Comportamento.on(s)){
      const p=s.cfg.profiles?.[a.profile],keys=['parochialism','inequityAlpha','inequityBeta','strongReciprocity','riskAversion','discountRate'];
      if(p)for(let i=0;i<keys.length;i++){
        const v=p[keys[i]];if(!Number.isFinite(v))continue;
        const f=i+8,g=a.genome.temperamento,n=clamp(v/(i===1||i===2?2:1)+.14*(field(g,f)-.5));
        a.genome.temperamento=g.slice(0,f*3)+Math.round(n*4095).toString(16).padStart(3,'0')+g.slice(f*3+3);
      }
    }
    express(s,a);
  }
  // Metade de cada gene vem de cada um dos pais (sorteando quais campos), e do programa inicial, metade das regras.
  function cross(rng,ga,gb,unit,n){
    const idx=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=floor(rng()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}
    const fromA=new Set(idx.slice(0,n/2|0).concat(n%2&&rng()<.5?[idx[n-1]]:[]));
    let out='';for(let i=0;i<n;i++)out+=(fromA.has(i)?ga:gb).substr(i*unit,unit);
    return out;
  }
  function birth(s,child,mother,father){
    const rng=s.rng,M=mother.genome,F=(father&&father.genome)||M;
    if(!M){found(s,child);return}
    child.genome={};
    for(const [k,n] of Object.entries(GENES))child.genome[k]=mutateNum(rng,cross(rng,M[k],F[k],3,n),Comportamento.on(s)&&k==='temperamento'?f=>f>=8?.02:.12:.12);
    let prog=cross(rng,M.comportamento,F.comportamento,16,RULES),out='';
    for(let i=0;i<RULES;i++)out+=mutateRule(rng,prog.substr(i*16,16),.35);
    child.genome.comportamento=out;
    express(s,child);
    // Criança: a destreza herdada só aparece com o crescimento; o resto da vida segue igual.
  }
  // ---------- Fatos ----------
  function region(s,a,reg,r,x,y){
    const W=s.world;
    switch(reg){
      case 0:return true;
      case 10:return hypot(x-a.x,y-a.y)<150;
      case 11:return hypot(x-a.x,y-a.y)<400;
      case 12:return hypot(x-a.cave.x,y-a.cave.y)<200;
      case 13:{if(a.group<0)return false;for(const f of s.flags||[])if(!f.dead&&f.group===a.group&&hypot(x-f.x,y-f.y)<f.radius)return true;
        const fd=W.funds.find(f=>f.built&&f.group===a.group);return !!fd&&hypot(x-fd.x,y-fd.y)<250}
      case 14:{const f=a.fund!=null?W.funds[a.fund]:null;return !!f&&hypot(x-f.x,y-f.y)<160}
      case 15:return hypot(x-(floor(r.b/16)+.5)/16*W.w,y-(r.b%16+.5)/16*W.h)<200;
      default:{const i=reg-1,c=i%3,rw=floor(i/3);return x>=c*W.w/3&&x<(c+1)*W.w/3&&y>=rw*W.h/3&&y<(rw+1)*W.h/3}
    }
  }
  function regionPoint(s,a,reg,r){
    const W=s.world;
    switch(reg){
      case 10:case 11:{const R=reg===10?80:250,an=s.rng()*6.283;return {x:a.x+R*Math.cos(an),y:a.y+R*Math.sin(an)}}
      case 12:return a.cave;
      case 13:{const f=(s.flags||[]).find(f=>!f.dead&&f.group===a.group);return f||W.funds.find(f=>f.built&&f.group===a.group)||a.cave}
      case 14:return a.fund!=null?W.funds[a.fund]:a.cave;
      case 15:return {x:(floor(r.b/16)+.5)/16*W.w,y:(r.b%16+.5)/16*W.h};
      case 0:return {x:s.rng()*W.w,y:s.rng()*W.h};
      default:{const i=reg-1;return {x:((i%3)+.2+.6*s.rng())*W.w/3,y:(floor(i/3)+.2+.6*s.rng())*W.h/3}}
    }
  }
  function timeShare(a,reg){
    const T=a.whereT,tot=T[12]||1;
    if(reg>=1&&reg<=9)return T[reg-1]/tot;
    if(reg===12)return T[9]/tot;if(reg===13)return T[10]/tot;if(reg===10||reg===11)return 1;if(reg===0)return 1;
    return T[11]/tot;
  }
  let cacheFrame=-1,cacheS=null;const cache=new Map();
  function listOf(s,a,cls){
    const C=CLASSES[cls];
    if(C[1].length<2){if(s!==cacheS||s.frame!==cacheFrame){cache.clear();cacheS=s;cacheFrame=s.frame}if(!cache.has(cls))cache.set(cls,C[1](s));return cache.get(cls)}
    // Dentro de uma passada de every10 o mundo nÃ£o muda entre as regras: listas por pessoa (e a do grupo) sÃ£o guardadas.
    if(passCache){const key=cls===28?'g'+cls+':'+a.group:cls+':'+a.id;let v=passCache.get(key);if(!v){v=C[1](s,a);passCache.set(key,v)}return v}
    return C[1](s,a);
  }
  let passCache=null;
  // Desempenho: o teste de regiÃ£o Ã© montado uma vez por medida (centro e raio ao quadrado), nÃ£o por objeto,
  // e a distÃ¢ncia compara quadrados (sem raiz). Mesmo resultado que region(); region() fica para quem a usa.
  function regionTest(s,a,reg,r){
    const W=s.world,circ=(cx,cy,R)=>{const R2=R*R;return (x,y)=>{const dx=x-cx,dy=y-cy;return dx*dx+dy*dy<R2}};
    switch(reg){
      case 0:return null;
      case 10:return circ(a.x,a.y,150);
      case 11:return circ(a.x,a.y,400);
      case 12:return circ(a.cave.x,a.cave.y,200);
      case 13:{if(a.group<0)return ()=>false;const fl=(s.flags||[]).filter(f=>!f.dead&&f.group===a.group).map(f=>circ(f.x,f.y,f.radius));
        const fd=W.funds.find(f=>f.built&&f.group===a.group),inF=fd?circ(fd.x,fd.y,250):null;
        return (x,y)=>{for(const t of fl)if(t(x,y))return true;return !!inF&&inF(x,y)}}
      case 14:{const f=a.fund!=null?W.funds[a.fund]:null;return f?circ(f.x,f.y,160):()=>false}
      case 15:return circ((floor(r.b/16)+.5)/16*W.w,(r.b%16+.5)/16*W.h,200);
      default:{const i=reg-1,c=i%3,rw=floor(i/3),x0=c*W.w/3,x1=(c+1)*W.w/3,y0=rw*W.h/3,y1=(rw+1)*W.h/3;return (x,y)=>x>=x0&&x<x1&&y>=y0&&y<y1}
    }
  }
  function measure(s,a,cls,reg,agg,r){
    if(agg===4)return timeShare(a,reg);
    const list=listOf(s,a,cls),q=CLASSES[cls][2],inR=regionTest(s,a,reg,r),ax=a.x,ay=a.y;
    let n=0,sum=0,best=null,bd2=1e18;
    for(const o of list){
      if(o.x!=null&&inR&&!inR(o.x,o.y))continue;
      n++;if(q)sum+=+q(o)||0;else sum++;
      if(o.x!=null&&o!==a){const dx=o.x-ax,dy=o.y-ay,d2=dx*dx+dy*dy;if(d2<bd2){bd2=d2;best=o}}
    }
    const bd=best?hypot(best.x-ax,best.y-ay):1e9;
    switch(agg){
      case 0:return n;case 1:return sum;case 2:return n>0?1:0;case 3:return best?bd:9999;
      case 5:return best&&(best.kind==='agent'?(a.ties.get(best.id)||0)>.5:a.claims.has(best.uid))?1:0;
    }
    return n;
  }
  function threshold(r){
    switch(r.agg){case 0:return r.b%24;case 1:return r.b/6;case 3:return r.b*2;case 4:return r.b/255;}
    return .5;
  }
  function holds(s,a,r){
    const v=measure(s,a,r.cls,r.reg,r.agg,r);
    switch(r.cmp){
      case 0:return v>threshold(r);
      case 1:return v<threshold(r);
      case 2:return v>(r.b/128)*measure(s,a,r.cls2,r.reg2,r.agg,r);
      case 3:return v<(r.b/128)*measure(s,a,r.cls2,r.reg2,r.agg,r);
      case 4:return v>0;
      case 5:return v<=0;
    }
    return false;
  }
  // ---------- Execução ----------
  // Avalia o programa de cada pessoa a cada meio minuto (um sexto das pessoas a cada 10 subpassos).
  function every10(s){
    s0=s;passCache=new Map();
    const k=floor(s.frame/10)%6;
    for(const a of s.agents){
      if(!a.prog||a.id%6!==k||a.dead)continue;
      const drive={};let any=false;
      for(const r of a.prog){
        if(r.form==='if'){
          if(r.on&&s.frame-r.since>FPM)r.on=false;
          if(!r.on&&s.frame>=r.cool&&holds(s,a,r)){r.on=true;r.since=s.frame;r.hits++;r.cool=s.frame+FPM*(2+10*s.rng());r.pt=null}
        }else{
          const was=r.on;r.on=holds(s,a,r);if(r.on&&!was){r.since=s.frame;r.hits++;r.pt=null}
        }
        if(!r.on)continue;any=true;
        const V=VERBS[r.verb],v=(.35+.65*r.amt)*r.w*.9;
        if(!V[2]&&(!drive[V[1]]||drive[V[1]].v<v))drive[V[1]]={v,rule:r};
      }
      a.drive=any?drive:null;
    }
    passCache=null;
  }
  // As ações de movimento viram uma opção própria: andar até um ponto.
  function options(s,a,ctx){
    if(!a.prog||!a.adult&&!(a.dev?.work>.3))return;
    for(const r of a.prog){
      if(!r.on)continue;const V=VERBS[r.verb];if(!V[2])continue;
      let p=null;
      if(V[1]==='goto')p=r.pt||=regionPoint(s,a,r.vreg,r);
      else if(V[1]==='wander'){const an=s.rng()*6.283;p={x:a.x+90*Math.cos(an),y:a.y+60*Math.sin(an)}}
      else if(V[1]==='home')p=a.cave;
      else{
        let best=null,bd=1e9;for(const o of listOf(s,a,r.cls))if(o.x!=null&&o!==a){const d=hypot(o.x-a.x,o.y-a.y);if(d<bd){bd=d;best=o}}
        if(!best||bd>600)continue;
        if(V[1]==='follow')p={x:best.x+(a.x>best.x?14:-14),y:best.y+4};
        else{const k=140/max(20,bd);p={x:a.x+(a.x-best.x)*k,y:a.y+(a.y-best.y)*k}}
      }
      if(!p)continue;
      const x=clamp(p.x,10,s.world.w-10),y=clamp(p.y,10,s.world.h-10);
      if(!s.world.dry(x,y)||hypot(x-a.x,y-a.y)<12)continue;
      const site={x,y,kind:'spot',uid:'spot'};
      ctx.consider({kind:'roam',site,t:.05,rule:r,what:V[0]},.15+.9*r.w*(.4+.6*r.amt)-.5*ctx.travel(site)-(V[1]==='flee'?0:.1));
    }
  }
  function finish(s,a,t){
    a.detail=(t.what?t.what[0].toUpperCase()+t.what.slice(1):'Andou')+' sem outro motivo além do próprio jeito de ser.';
    return 0;
  }
  function label(s,a,t){
    if(t.kind!=='roam')return null;
    return [t.what==='fugir do mais próximo'?'Afastando-se':t.what==='seguir o mais próximo'?'Seguindo alguém':t.what==='voltar para casa'?'Voltando para casa':t.what==='vagar'?'Vagando':'Indo a um lugar que lhe agrada','eat'];
  }
  // ---------- Aprendizagem: ganhos e perdas, e cultura ----------
  const success=a=>a.energy+.4*(a.sat||0)+(a.hp||0)*.2+40*(a.status||0);
  const prestige=a=>.25+(a.status||0)+.004*a.energy+.004*(a.sat||0);
  function minute(s,m){
    s0=s;
    const W=s.world;let changed=0,copied=0,active=0,rules=0;
    for(const a of s.agents){
      if(a.dead||!a.adult)continue;
      const side=a.side??={};
      const goal=side.goal;
      if(goal&&goal.until>s.frame)continue;
      const need=Comportamento.on(s)?s.econ.FOOD.reduce((n,k)=>n+CavernaUso.available(a,k),0):s.econ.foodOf(a.stock)+s.econ.foodOf(a.cave.stock);
      const family=s.agents.filter(b=>!b.dead&&b.cave===a.cave);
      const kinNeed=family.some(b=>b!==a&&b.energy<38);
      const group=s.groups.find(g=>g.id===a.group);
      const collective=group?.mapGoal&&group.mapGoal.until>s.frame;
      side.goal=Comportamento.on(s)&&need>=2&&(a.chill||0)>.9?{kind:'shelter',until:s.frame+2*FPM}:need<2?{kind:'survival',until:s.frame+2*FPM}:kinNeed?{kind:'care',until:s.frame+FPM}:collective?{kind:'collective',purpose:group.mapGoal.purpose,until:group.mapGoal.until}:{kind:a.cul?.[2]>.7?'ritual':'craft',until:s.frame+2*FPM};
    }
    for(const g of s.groups){
      const members=g.members.map(id=>s.all[id]).filter(a=>a&&!a.dead&&a.adult);
      const counts=new Map();
      for(const a of members){const key=a.side?.goal?.kind;if(key)counts.set(key,(counts.get(key)||0)+1)}
      const choice=[...counts].sort((a,b)=>b[1]-a[1])[0];
      g.jointAction=Comportamento.coordinate(s,g,members,choice&&members.length>=3&&choice[1]>=Math.ceil(members.length*.6)?{kind:choice[0],until:s.frame+FPM}:null);
    }
    for(const a of s.agents){
      if(!a.genome&&a.adult)found(s,a);
      if(!a.prog)continue;
      // Onde a pessoa passa o tempo (para os fatos de "parte do meu tempo").
      const T=a.whereT;for(let i=0;i<13;i++)T[i]*=.97;
      const c=min(2,floor(a.x/(W.w/3))),r=min(2,floor(a.y/(W.h/3)));T[r*3+c]+=1;
      if(dist(a,a.cave)<200)T[9]+=1;if(region(s,a,13,null,a.x,a.y))T[10]+=1;if(a.fund!=null&&region(s,a,14,null,a.x,a.y))T[11]+=1;T[12]+=1;
      // Correlação entre a regra estar ativa e a vida melhorar ou piorar.
      const sc=success(a),d=a.succPrev==null?0:sc-a.succPrev;a.succPrev=sc;
      a.dBase=.9*a.dBase+.1*d;
      for(const ru of a.prog){
        rules++;
        if(ru.on){active++;ru.score=.85*ru.score+(d-a.dBase)}else ru.score*=.97;
        const flex=1-ru.rig;
        ru.w=clamp(ru.w+.02*flex*Math.tanh(ru.score/6),.05,1);
        // Regra fraca e pouco rígida se transforma.
        if(ru.w<.12&&s.rng()<.25*flex){
          const nr=decode(mutateRule(s.rng,mutateRule(s.rng,ru.hex,1),1),.35);Object.assign(ru,nr);changed++;
        }
      }
      // Absorção cultural: de quem se admira e com quem se tem laço, perto.
      if(a.adult&&s.rng()<.07){
        let model=null,mv=prestige(a)*1.1;
        for(const [id,w] of a.ties){if(w<.4)continue;const b=s.all[id];if(!b||b.dead||!b.prog||dist(a,b)>220)continue;const p=prestige(b);if(p>mv){mv=p;model=b}}
        if(model){
          const best=model.prog.reduce((x,y)=>y.score*y.w>x.score*x.w?y:x);
          const weak=a.prog.reduce((x,y)=>(1-y.rig)*(1.1-y.w)>(1-x.rig)*(1.1-x.w)?y:x);
          const lang=typeof Lang!=='undefined'?Lang.intel(a,model):1;
          if(best.w>.3&&s.rng()<(1-weak.rig)*lang&&!a.prog.some(x=>x.hex===best.hex)){
            Object.assign(weak,decode(mutateRule(s.rng,best.hex,.3),.3));copied++;
            if(s.rng()<.06)s.events.push({tick:s.tick,frame:s.frame,type:'learn',agent:a.id,text:a.name+' copiou de '+model.name+' um costume: «'+text(s,weak,a)+'».'});
          }
        }
      }
    }
    m.genChanged=changed;m.genCopied=copied;m.genActive=rules?active/rules:0;
  }
  // ---------- Texto ----------
  function factText(s,r){
    const C=CLASSES[r.cls][0],R=LOCATED(r.cls)?' '+IN[r.reg]:'',N=threshold(r),R2=LOCATED(r.cls2)?' '+IN[r.reg2]:'';
    const num=x=>Number.isInteger(x)?String(x):x.toFixed(1).replace('.',',');
    let f;
    switch(r.agg){
      case 0:f='o número de '+C+R;break;
      case 1:f=(CLASSES[r.cls][2]?'o que há em ':'o número de ')+C+R;break;
      case 2:f='há '+C+R;break;
      case 3:f='a distância até '+C+R+' (o mais próximo)';break;
      case 4:f='a parte do meu tempo '+IN[r.reg];break;
      case 5:f='o mais próximo de '+C+R+' é '+(r.cls<8?'amigo':'meu');break;
    }
    if(r.agg===2||r.agg===5)return r.cmp===5||r.cmp===1?(r.agg===2?'não há '+C+R:f.replace(/ é (amigo|meu)$/,' não é $1')):f;
    switch(r.cmp){
      case 0:return f+' passa de '+(r.agg===4?Math.round(100*N)+'%':num(N));
      case 1:return f+' é menor que '+(r.agg===4?Math.round(100*N)+'%':num(N));
      case 2:return f+' passa de '+Math.round(100*r.b/128)+'% do mesmo para '+CLASSES[r.cls2][0]+R2;
      case 3:return f+' fica abaixo de '+Math.round(100*r.b/128)+'% do mesmo para '+CLASSES[r.cls2][0]+R2;
      case 4:return f+' não é zero';
      case 5:return f+' é zero';
    }
  }
  function verbText(r){
    const V=VERBS[r.verb];
    if(V[1]==='goto')return 'ir até '+REGIONS[r.vreg];
    if(V[1]==='follow'||V[1]==='flee')return V[0]+' de '+CLASSES[r.cls][0];
    return V[0];
  }
  function text(s,r,a){return (r.form==='if'?'Se ':'Enquanto ')+factText(s,r)+', '+verbText(r)}
  function describe(s,a){
    if(!a.prog)return [];
    return a.prog.map(r=>({text:text(s,r,a),on:r.on,w:r.w,rig:r.rig,hex:r.hex}));
  }
  function goalBias(s,a,o){
    const joint=s.groups.find(g=>g.id===a.group)?.jointAction;
    const coordinated=Comportamento.jointBias(s,a,o,joint);if(coordinated)return coordinated;
    if(joint?.until>s.frame){const matches=joint.kind==='survival'?['gather','harvest','hunt','fish','cook','fund']:joint.kind==='care'?['gift','deliver','fund']:joint.kind==='share'?['gift','contribute','fund']:joint.kind==='rite'?['ritual','rite','plaza']:joint.kind==='craft'?['craft','process','build']:[];if(matches.includes(o.kind))return .06}
    const goal=a.side?.goal;if(!goal||goal.until<=s.frame)return 0;
    if(goal.kind==='survival')return ['gather','harvest','hunt','fish','cook','fund'].includes(o.kind)?.16:0;
    if(goal.kind==='shelter')return ['settle','prepareCave','construct','upgrade','build','sleep'].includes(o.kind)?.14:0;
    if(goal.kind==='care')return ['share','gift','deliver','fund'].includes(o.kind)?.12:0;
    if(goal.kind==='ritual')return ['ritual','rite','plaza'].includes(o.kind)?.08:0;
    if(goal.kind==='craft')return ['craft','build','process'].includes(o.kind)?.06:0;
    if(goal.kind==='collective'&&goal.purpose==='rota')return ['pave','market'].includes(o.kind)?.1:0;
    if(goal.kind==='collective'&&goal.purpose==='moradia')return ['settle','migrate','build'].includes(o.kind)?.1:0;
    return goal.kind==='collective'&&goal.purpose==='lavoura'&&['plant','harvest'].includes(o.kind)?.1:0;
  }
  function init(s){
    s0=s;
    for(const a of s.agents)if(!a.genome)found(s,a);
  }
  return {KINDS,CLASSES,REGIONS,VERBS,init,found,birth,express,every10,options,finish,label,minute,goalBias,describe,text,decode};
})();
