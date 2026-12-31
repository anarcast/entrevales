/* Terras: áreas reivindicadas de qualquer tamanho, por uma pessoa ou por um grupo.
   Uma terra é um círculo (centro, raio) que alguém marca a partir do que usa. Nada nela é "propriedade" por decreto:
     1. a reivindicação vale pela defesa: quem a defende (a pessoa, o grupo, vigias, quem fica junto da abertura da cerca)
        soma força; quem queria usar a terra sente isso como resistência;
     2. quem se afasta por medo do defensor está, na prática, reconhecendo a terra: o reconhecimento (recog) sobe com
        quantos de fora recuam. Só terra reconhecida passa a dar posse sobre o que há dentro (árvores, jazidas, plantações);
     3. o dono pode impor obrigações sobre a terra mesmo antes de ela ser reconhecida: uso exclusivo, proibido entrar,
        taxa de passagem. Elas pesam nas opções de quem não é da terra (resistência, custo e taxa paga ao usar);
     4. a cerca é erguida aos poucos, um trecho por vez (madeira, depois muro de pedra, cada trecho com sua altura),
        sempre com uma abertura. Cerca alta e completa multiplica a defesa; muro baixo é fácil de pular.
   Tudo vive em s.lands; nada é sorteado: as opções entram na decisão comum de cada agente. cfg.lands=0 desliga. */
const Lands = (() => {
  'use strict';
  const {min,max,abs,floor,sqrt,hypot,ceil,cos,sin,PI}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  const KINDS=new Set(['claimland','landrule','fenceland','placebox','commonize']);
  const SIZES=[{k:'um ponto',r:34},{k:'pequena',r:70},{k:'média',r:130},{k:'grande',r:220},{k:'imensa',r:340}];
  const RULES={excl:'uso exclusivo',noEntry:'proibido entrar',fee:'taxa de passagem'};
  const HNAME=['sem cerca','cerca de madeira','muro baixo','muro alto'];
  const G=(s,id)=>id==null||id<0?null:s.groups.find(g=>g.id===id)||null;
  const resOf=o=>o.kind==='tree'?(o.type==='fruit'?'f':'w'):o.kind==='rock'?'s':o.kind==='deposit'?o.res:o.kind==='animal'?'m':'g';
  const T=s=>s.tot??={};
  const tally=(s,k,n=1)=>{const t=T(s);t[k]=(t[k]||0)+n};
  function init(s){s.lands=[];s.landSerial=0}
  const live=s=>(s.lands??=[]).filter(l=>!l.dead);
  const inside=(l,x,y)=>hypot(x-l.x,y-l.y)<l.r;
  function at(s,x,y){const out=[];for(const l of s.lands||[])if(!l.dead&&abs(x-l.x)<l.r&&inside(l,x,y))out.push(l);return out}
  // Quem é "de dentro": o dono, o grupo dono, quem aderiu a ele, ou quem tem pacto com o dono.
  function insider(s,l,a){
    if(a.id===l.owner||l.commons||l.subs?.has(a.id))return true;
    if(l.group!=null&&(a.group===l.group||a.adopt?.has(l.group)))return true;
    const o=s.all[l.owner];
    return !!(o&&!o.dead&&Social.bound(s,o,a));
  }
  function owners(s,l){
    if(l.group!=null){const g=G(s,l.group);return g?g.members.map(i=>s.all[i]).filter(m=>m&&!m.dead):[]}
    const o=s.all[l.owner];return o&&!o.dead?[o]:[];
  }
  const nseg=r=>clamp(ceil(2*PI*r/62),6,22);
  const gapAt=l=>{const n=l.fence.h.length;return n>=12?[0,1]:[0]};
  const openPoint=l=>({x:l.x+l.r*cos(l.fence.ang),y:l.y+l.r*sin(l.fence.ang)});
  // Cerca: altura média dos trechos fora da abertura (0 a 3) e fração construída.
  function fenceStat(l){
    const gap=gapAt(l);let sum=0,built=0,n=0;
    l.fence.h.forEach((h,i)=>{if(gap.includes(i))return;n++;sum+=h;if(h>0)built++});
    return {mean:n?sum/n:0,frac:n?built/n:0,n};
  }
  // Força de quem defende a terra agora: gente de dentro por perto, vigias, e o dobro de peso junto da abertura quando há cerca.
  function defense(s,l){
    if(l.defT!=null&&s.frame-l.defT<20)return l.def;
    const fs=fenceStat(l),op=fs.frac>.3?openPoint(l):null;let d=0;
    for(const g of owners(s,l)){
      if(!g.adult||g.dead||dist(g,l)>l.r+110)continue;
      let w=g.strength*(1+.35*s.econ.toolTier(g,'spear')+.16*(1-Math.exp(-(g.exp?.guard||0)/6)));
      if(g.guarding===l||l.guards.has(g))w*=1.5;else if(g.task?.kind==='sleep')w*=.2;else w*=.55;
      if(op&&dist(g,op)<90)w*=1.5;
      d+=w;
    }
    l.def=d;l.defT=s.frame;return d;
  }
  const strict=l=>l.rules.noEntry?1.25:l.rules.excl?1:l.rules.fee?.5:.35;
  // Um turno real ergue até três trechos e consome meia unidade por trecho, inclusive quando muda de altura.
  function fenceStep(l,wood,stone){
    const copy={...l,fence:{...l.fence,h:l.fence.h.slice()}},rest={w:wood,s:stone},material={w:0,s:0};let n=0;
    for(let k=0;k<3;k++){
      const i=nextSeg(copy);if(i<0)break;
      const key=copy.fence.h[i]<1?'w':'s';if(rest[key]<.5)break;
      rest[key]-=.5;material[key]+=.5;copy.fence.h[i]++;copy.fence.next=(i+1)%copy.fence.h.length;n++;
    }
    return {n,material,stats:fenceStat(copy)};
  }
  // O mesmo multiplicador de resistência que access() aplica. A abertura continua atravessável.
  const fenceFear=(l,d,fs)=>d*strict(l)*(1+.7*fs.mean*fs.frac)*(fs.mean<1.5&&fs.frac>.5?1.15:1);
  function fenceAvoided(s,l,fs,target){
    const d=defense(s,l),power=l.lossN>0?l.lossPower/l.lossN:1;
    const before=.8*fenceFear(l,d,fs),after=.8*fenceFear(l,d,target);
    return max(0,1-(power+.66*before+.09)/(power+.66*after+.09));
  }
  function fenceLossFlow(s,l,ctx,fs,target,stake){
    const observed=Object.entries(l.lossSeen||{}).reduce((sum,[k,n])=>sum+ctx.gain(k,.04*n),0);
    const risk=observed+.04*(l.contested?.4:0)*stake;
    return risk*fenceAvoided(s,l,fs,target);
  }
  function witnessLoss(s,l,a,info,obj){
    if(!Valor.on(s)||!info.goods||!owners(s,l).some(b=>dist(b,obj)<240))return;
    const goods=Object.entries(info.goods).filter(([k,n])=>n>0&&s.econ.GOODS[k]);if(!goods.length)return;
    const loss=l.lossSeen??={};for(const [k,n] of goods)loss[k]=(loss[k]||0)+n;
    l.lossN=(l.lossN||0)+1;l.lossPower=(l.lossPower||0)+max(.1,a.strength||1);
  }
  // ---------- Valor esperado de um fundo na terra ----------
  // O que um fundo traz e já existe no mundo: a comida guardada nele apodrece menos que na toca (`KEEP[nível]`, que cai a cada
  // depósito de madeira). Ganho = comida que os de dentro guardam em casa × taxa de estrago × quanto o fundo estraga a menos
  // que a toca de cada um, somado com o peso da solidariedade de quem decide (altruísmo é o peso do ganho alheio) e levado
  // ao horizonte (25 min + idade da terra). O nível alcançável vem da madeira que os de dentro têm (cada depósito custa 2+.5·nível):
  // o ganho total se reparte pelos depósitos necessários, e o já obtido pelo fundo existente é descontado.
  // Além da conservação, dois ganhos que só um fundo novo traz (num fundo já existente já estão sendo colhidos):
  // · Abrigo noturno: dormir junto de vizinhos defende mais que em casa (`Life.defense`: .12 por aliado até 6, menos .08·nível da toca).
  //   Dano de um ataque = (16+14r)·(1−defesa), energia .6 e vida 1, em comida a 34 de energia por unidade (`economy.js`). A taxa de
  //   ataques de cada um vem do seu `danger` (sobe .15 por ataque por perto e decai .999 por quadro); só vale na fração noturna do dia.
  // · Seguro: repartir comida iguala os estoques e a utilidade da comida é côncava (`V·2,8·log1p(n/2,8)`, a de `economy.js`):
  //   n·U(média) − ΣU(estoque), todo dia, pesado pela solidariedade (só repartem os que se importam com os outros).
  let nightFrac=null;
  function fundValue(s,a,l,V){
    const m=floor(s.frame/FPM);
    if(l.fvc?.m!==m){
      const rows=[];let wood=0;
      for(const b of s.agents){
        if(!b.adult||b.dead||!b.cave||dist(b,l)>l.r+300||!(l.commons||insider(s,l,b)))continue;
        if(l.novo&&FundoGrupo.served(s,b))continue; // R1-3: já tem fundo perto de casa
        const st=b.cave.stock,f=(st.f||0)+(st.g||0)+(st.m||0)+(st.p||0);
        const own=(b.stock.f||0)+(b.stock.g||0)+(b.stock.m||0)+(b.stock.p||0);
        rows.push({id:b.id,f,x:f+own,k:s.econ.KEEP[b.cave.level||0]*(b.cave.store?.rot??1),danger:b.danger||0,lvl:b.cave.level||0,
          ally:s.agents.reduce((n,c)=>n+(c!==b&&c.cave===b.cave?1:0),0)});
        wood+=(b.stock.w||0)+(st.w||0);
      }
      l.fvc={m,rows,wood};
    }
    const {rows,wood}=l.fvc,KEEP=s.econ.KEEP,f=l.fund!=null?s.world.funds[l.fund]:null,cur=f?f.level:-1;
    let w=wood,top=cur;
    while(top<6&&w>=2+.5*(top+1)){w-=2+.5*(top+1);top++}
    if(top<=cur)top=min(6,cur+1);
    // O primeiro depósito já traz abrigo/seguro. Cada próximo depósito é uma melhoria independente.
    if(Valor.on(s)&&s.cfg.valorDeposito!==0)top=min(6,cur+1);
    const kin=a.solidarity*(s.cfg.collective??1);
    const gain=L=>{
      const keep=s.cfg.granaryAdvantage===0?KEEP[L]:Economy.storageKeep(s,f||{kind:'fund',built:true,x:l.x,y:l.y,novo:l.novo?l:null},L);
      let g=0;for(const r of rows)g+=(r.id===a.id?1:clamp(kin))*r.f*max(0,r.k-keep);return g;
    };
    const horizon=Valor.on(s)&&s.cfg.valorDeposito!==0?Valor.horizonte(s,a):25+max(0,(s.frame-l.born)/FPM);
    const keep=s.cfg.spoilage*horizon*(V.f||.3)*(gain(top)-(cur>=0?gain(cur):0));
    let shelter=0,insure=0;
    if(cur<0&&rows.length>1){
      const n=rows.length,w=r=>r.id===a.id?1:clamp(kin),Vf=V.f||.3;
      if(nightFrac==null){let k=0;for(let i=0;i<48;i++)if(Life.isNight({frame:i*Life.DAY/48,dayOffset:0}))k++;nightFrac=k/48}
      const dmg=1.6*(16+14*.5)/34;
      for(const r of rows)shelter+=w(r)*Social.attackRate(s,r.danger)*max(0,.12*(min(6,n-1)-min(6,r.ally))-.08*r.lvl);
      shelter*=horizon*nightFrac*dmg*Vf;
      const U=x=>Vf*2.8*Math.log1p(x/2.8);
      let tot=0,now=0;for(const r of rows){tot+=r.x;now+=U(r.x)}
      const days=horizon*FPM/Life.DAY,kinAvg=(1+kin*(n-1))/n;
      insure=max(0,n*U(tot/n)-now)*kinAvg*days;
    }
    const net=keep+shelter+insure;
    if(s.probeFV)s.probeFV(keep,shelter,insure,cur);
    return {net,fluxoPorMin:net/max(1e-9,horizon),boxes:top-cur,parts:{keep,shelter,insure}};
  }
  // ---------- Opções ----------
  function options(s,a,ctx){
    if(s.cfg.lands===0||!a.adult)return;
    s.lands??=[];
    const V=ctx.V,g=a.group>=0?G(s,a.group):null,claim=a.strategy?.claim??.5;
    const mine=s.lands.filter(l=>!l.dead&&(l.owner===a.id||(g&&l.group===g.id)));
    // 1. Reivindicar uma terra a partir do que se usa. O tamanho vem da dispersão do uso; grupos reivindicam maior.
    const pts=[];let sx=0,sy=0,sw=0,n=0;
    for(const [uid,u] of a.usage||[]){
      if(u<.6||n++>50)continue;
      const o=s.objects.get(uid);if(!o||o.dead||o.removed||o.x==null||o.kind==='agent'||o.kind==='land'||o.kind==='flag')continue;
      if(dist(a,o)>420)continue;
      pts.push([o,u]);sx+=o.x*u;sy+=o.y*u;sw+=u;
    }
    if(pts.length>=2&&mine.length<(g?5:3)&&s.rng()<.5){
      const cx=sx/sw,cy=sy/sw;let v2=0;for(const [o,u] of pts)v2+=u*((o.x-cx)**2+(o.y-cy)**2);
      const spread=sqrt(v2/sw);
      let idx=SIZES.findIndex(z=>z.r>=spread*1.5+26);if(idx<0)idx=SIZES.length-1;
      const grp=!!g&&(a.ident||0)>.3&&s.rng()<.25+.6*(a.ident||0);
      const cap=grp?4:2+(claim>.65?1:0)+(claim>.85?1:0);
      if(grp&&idx<3)idx++;
      idx=min(idx,cap);
      const r=SIZES[idx].r,here={x:cx,y:cy};
      const covered=mine.some(l=>dist(l,here)<l.r*.8&&l.r>=r*.7);
      const rival=s.lands.find(l=>!l.dead&&!(l.owner===a.id||(g&&l.group===g.id))&&dist(l,here)<l.r&&l.recog>=.5);
      if(!covered&&!rival){
        let worth=0;for(const [o,u] of pts)if(hypot(o.x-cx,o.y-cy)<r)worth+=min(3,u)*(V[resOf(o)]||.3);
        const W=s.world,site=W.dry(cx,cy)?{x:cx,y:cy,kind:'spot',uid:'spot'}:{x:pts[0][0].x,y:pts[0][0].y,kind:'spot',uid:'spot'};
        const contest=s.lands.some(l=>!l.dead&&!(l.owner===a.id)&&dist(l,here)<(l.r+r)*.6);
        const v=.1+.2*worth*(.45+claim)*(grp?.55+(a.ident||0):1)*(contest?.65:1)-.0002*r-ctx.work(.2+.06*idx)-.6*ctx.travel(site);
        ctx.consider({kind:'claimland',site,r,idx,grp,worth,t:.2+.06*idx},v);
      }
    }
    // Terra dedicada ao comum é cuidada por qualquer um que se importe: cerca e depósitos ficam à vista de todos.
    const tend=mine.concat(s.lands.filter(l=>!l.dead&&l.commons&&!mine.includes(l)));
    for(const l of tend){
      const own=!l.commons&&mine.includes(l);
      // 2. Impor uma obrigação sobre a terra (vale mesmo sem reconhecimento).
      const pend=Object.keys(RULES).filter(k=>!l.rules[k]&&!(typeof RegraDono!=='undefined'&&RegraDono.segura(s,l,k)));
      if(own&&pend.length&&dist(a,l)<600){
        const press=min(3,l.intr)+(l.contested?.4:0);
        const w={excl:1+.6*press,fee:.5+(a.strategy?.trade??.5)+.2*l.r/100,noEntry:.2+.9*press*(.5+a.boldness*.5)};
        let tot=0;for(const k of pend)tot+=w[k];let q=s.rng()*tot,rule=pend[0];for(const k of pend){q-=w[k];if(q<=0){rule=k;break}}
        const v=.5+.4*press+.3*l.recog+.12*(claim-.5)+.08*l.worth01-ctx.work(.15)-.5*ctx.travel(l)-.05*Object.keys(l.rules).length;
        ctx.consider({kind:'landrule',site:l,rule,t:.15},v);
      }
      // 3. Cercar aos poucos: um trecho por vez, do mais baixo ao mais alto.
      const fs=fenceStat(l);
      // Terra de grupo pode ser cercada em qualquer tamanho (a cerca tem no máximo 22 trechos); a de um só, até 130.
      if((l.group!=null||l.r<=130)&&dist(a,l)<520){
        const wood=CavernaUso.available(a,'w'),stone=CavernaUso.available(a,'s');
        const idx=nextSeg(l),h=idx>=0?l.fence.h[idx]:3;
        const need=h<1?wood>=.6:stone>=.6;
        if(idx>=0&&h<3&&need){
          // Valor da cerca = o que ela poupa. Invasões: `intr` decai 4% por minuto, então a taxa é .04·intr por minuto.
          // Em jogo: o que há dentro (worth01·6, em unidades de valor) e o rebanho cercado. Proteção: a mesma combinação
          // média × fração que `access` usa para o medo de quem é de fora; só a cerca completa protege, então o ganho do
          // projeto inteiro se reparte pelos degraus que faltam. Horizonte: 25 min (memória de `intr`) mais a idade da terra.
          const herd=s.world.animals.filter(n=>n.pen===l&&!n.dead).length;
          const stake=6*l.worth01+herd*(V.m||.3);
          const rate=.04*(l.intr+(l.contested?.4:0));
          const age=max(0,(s.frame-l.born)/FPM),horizon=25+age;
          const P=fs.mean*fs.frac/3;
          let left=0;l.fence.h.forEach((x,i)=>{if(!gapAt(l).includes(i))left+=3-x});
          let v=rate*horizon*stake*(1-P)/max(1,left)-ctx.work(.45)-.5*ctx.travel(l)-(h<1?.45*(V.w||.3):.6*(V.s||.3));
          if(Valor.on(s)){
            const step=fenceStep(l,wood,stone);
            const material=Object.entries(step.material).reduce((sum,[k,n])=>sum+n*(V[k]||.3),0);
            const members=max(1,g?.members.length||1);
            const partilha=l.owner===a.id?1:(1+(members-1)*clamp(a.solidarity*(s.cfg.collective??1)))/members;
            v=Valor.projeto(s,a,{fluxoPorMin:fenceLossFlow(s,l,ctx,fs,step.stats,stake),custoMaterial:material,partilha,custoTurno:ctx.work(.45)+.5*ctx.travel(l)});
          }
          // Terra que pode virar fundo: a cerca também é o primeiro passo dele; o ganho do fundo se reparte entre degraus e depósitos.
          if(s.cfg.fenceFund!==false&&!s.cfg.fundOff&&(l.group!=null||l.commons||l.recog<.4)&&(l.fund!=null||!s.world.funds.some(g=>g.built&&dist(g,l)<240))){
            if(FundoGrupo.on(s))v+=FundoGrupo.fenceValue(s,a,l,V,fs,()=>fundValue(s,a,l,V));else{const fv=fundValue(s,a,l,V);v+=fv.net/max(1,left+fv.boxes)}
          }
          ctx.consider({kind:'fenceland',site:l,seg:idx,t:.45},v);
        }
      }
      // 3a. Abrir um cercado próprio a todos (dedicá-lo ao comum): só assim deixa de ser propriedade de um indivíduo.
      if(s.cfg.fenceFund!==false&&l.group==null&&!l.commons&&l.owner===a.id&&fs.frac>=.6&&l.r<=240&&dist(a,l)<520){
        const v=.5+.7*a.solidarity*(s.cfg.collective??1)+.45*a.cul[2]+.4*min(1,(a.rotLoss||0)*2)+.25*min(1,a.danger||0)-.5*(claim-.3)*(.3+l.recog)-ctx.work(.2)-.4*ctx.travel(l);
        ctx.consider({kind:'commonize',site:l,t:.2},v);
      }
      // 3b. Depósito de madeira: um cercado fechado com um depósito vira fundo comum; mais depósitos, mais capacidade.
      // cfg.fundOff (controle de experimento, padrão desligado): ninguém instala depósito, logo nenhum fundo nasce.
      if(s.cfg.fenceFund!==false&&!s.cfg.fundOff&&(fs.frac>=.6||l.aberto)&&(l.group!=null||l.commons||l.recog<.4)&&(l.group!=null||l.r<=240)&&dist(a,l)<520){
        const W=s.world,f=l.fund!=null?W.funds[l.fund]:null,lvl=f?f.level+1:0;
        const wood=CavernaUso.available(a,'w');
        if(lvl<7&&wood>=2+.5*lvl&&(f||!W.funds.some(g=>g.built&&dist(g,l)<240))){
          const fv=fundValue(s,a,l,V);
          const material=(2+.5*lvl)*(V.w||.3),turno=ctx.work(.4)+.5*ctx.travel(l);
          const v=Valor.on(s)&&s.cfg.valorDeposito!==0?Valor.projeto(s,a,{fluxoPorMin:fv.fluxoPorMin,turnosFaltam:fv.boxes,custoMaterial:material,custoTurno:turno}):fv.net/max(1,fv.boxes)-ctx.work(.4)-.5*ctx.travel(l)-material;
          ctx.consider({kind:'placebox',site:l,t:.4},v);
        }
      }
      // 4. Vigiar a própria terra quando há intrusos.
      if(own&&(l.intr>.5||l.rules.noEntry||l.rules.excl)&&dist(a,l)<500){
        const h=min(a.capacity*.4,.35);
        ctx.consider({kind:'guard',site:l,h,t:h},(.05+.26*min(2,l.intr)+.1*(l.rules.noEntry?1:l.rules.excl?.7:0))*(typeof Direito!=='undefined'?Direito.vigia(s,l):1)-ctx.work(h)-ctx.travel(l));
      }
    }
  }
  // Trecho cujo ponto médio cai em lago, rio ou mar: a água já barra, não se ergue cerca ali (SPEC §14.1, #209).
  const wetSeg=(s,l,i)=>{const N=l.fence.h.length,t=l.fence.ang+(i+.5)/N*6.2832;return s.world.bank(l.x+l.r*cos(t),l.y+l.r*.8*sin(t))<4};
  // Próximo trecho a erguer: continua de onde parou, sempre o mais baixo, sem tocar na abertura.
  function nextSeg(l){
    const gap=gapAt(l),N=l.fence.h.length;let best=-1,bh=9;
    for(let k=0;k<N;k++){const i=(l.fence.next+k)%N;if(gap.includes(i))continue;const h=l.fence.h[i];if(h<bh){bh=h;best=i}}
    return bh>=3?-1:best;
  }
  // ---------- Execução ----------
  function finish(s,a,t){
    const g=a.group>=0?G(s,a.group):null,E=s.econ;
    switch(t.kind){
      case 'claimland':{
        if(t.grp&&!g)return 0;
        const x=Math.round(t.site.x),y=Math.round(t.site.y);
        if(s.world.bank(x,y)<4)return 0;
        if(typeof Sacra!=='undefined'&&Sacra.blocked(s,x,y,t.r)){tally(s,'sacraCercoBarrado');return 0}
        if(s.lands.some(l=>!l.dead&&dist(l,{x,y})<l.r*.5&&(t.grp?l.group===g.id:l.owner===a.id)))return 0;
        const N=nseg(t.r),id=s.landSerial++;
        // A abertura fica voltada para o abrigo de quem cerca (o caminho de casa).
        const home=a.cave||{x:x+1,y:y};
        const l={id,uid:'L'+id,kind:'land',x,y,r:t.r,size:SIZES[t.idx].k,idx:t.idx,owner:a.id,group:t.grp?g.id:null,born:s.frame,
          rules:{},fence:{h:new Array(N).fill(0),next:0,ang:Math.atan2(home.y-y,home.x-x)},intr:0,breaches:0,recog:0,det:new Map(),
          worth01:clamp(t.worth/6),contested:0,paid:0,seen:false};
        // Rotaciona a cerca de modo que o trecho 0 seja o da abertura.
        l.fence.next=2;
        // Trechos sobre a água contam como fechados (barreira natural) e não são desenhados nem erguidos.
        l.fence.wet=l.fence.h.map((_,i)=>wetSeg(s,l,i));l.fence.wet.forEach((w,i)=>{if(w)l.fence.h[i]=3});
        s.register(l);s.lands.push(l);
        tally(s,'landClaims');if(l.group!=null)tally(s,'landGroup');tally(s,'landSize'+t.idx);
        for(const o of s.lands)if(o!==l&&!o.dead&&o.owner!==a.id&&dist(o,l)<(o.r+l.r)*.6){o.contested++;l.contested++}
        if(l.group!=null)a.ident=min(1,(a.ident||0)+.02);
        a.detail='Marcou uma terra '+l.size+(l.group!=null?' para '+g.name:' para si')+'.';
        s.emit('fence',a.id,a.name+' reivindicou uma terra '+l.size+(l.group!=null?' em nome de '+g.name:'')+'.',1,x,y);
        return 1;
      }
      case 'landrule':{
        const l=t.site;if(!l||l.dead||l.rules[t.rule])return 0;
        l.rules[t.rule]=t.rule==='fee'?+(.25+.0035*l.r).toFixed(2):true;
        tally(s,'landRules');tally(s,'landRule_'+t.rule);waterDisputes(s,l);
        // Quem vê a regra sendo anunciada tende a adotar o respeito às marcas dos outros.
        for(const b of s.agents)if(b!==a&&b.adult&&dist(b,l)<l.r+160&&!insider(s,l,b))Social.record(s,b,'respect');
        a.detail='Impôs sobre a terra: '+RULES[t.rule]+'.';
        s.emit('fence',a.id,a.name+' impôs '+RULES[t.rule]+' sobre '+(l.group!=null?'a terra de '+(G(s,l.group)?.name||'seu grupo'):'a sua terra')+'.',1,l.x,l.y);
        return 1;
      }
      case 'commonize':{
        const l=t.site;if(!l||l.dead||l.commons)return 0;
        l.commons=true;l.recog=0;l.seen=false;l.rules={};l.det.clear();tally(s,'landCommons');
        s.emit('build',a.id,a.name+' abriu o seu cercado a todos, como terra comum.',1,l.x,l.y);
        a.detail='Dedicou o cercado ao comum.';
        return 1;
      }
      case 'placebox':{
        let l=t.site;if(!l||l.dead)return 0;
        if(t.reparo)return FundoGrupo.repair(s,a,l);
        if(t.novo){if(CavernaUso.available(a,'w')<2||!(l=FundoGrupo.mark(s,a,l)))return 0}
        const W=s.world;let f=l.fund!=null?W.funds[l.fund]:null;
        const need=2+.5*(f?f.level+1:0);
        if(CavernaUso.available(a,'w')<need||(f&&f.level>=6))return 0;
        if(!f){
          if(W.funds.some(g=>g.built&&dist(g,l)<240))return 0;
          s.acc.input.w+=E.use(a,'w',need);
          f=W.addFund(l.x,l.y);Oficios.initFund(s,f);
          f.built=true;f.progress={...E.FUND_BUILD};f.group=l.group??-1;f.founder=a.id;f.builders.set(a.id,1);f.landUid=l.uid;
          l.fund=f.id;tally(s,'landFund');
          Social.founded(s,f);
          for(const b of s.agents)b.buildAt=0;
          s.emit('build',a.id,a.name+' instalou o primeiro depósito de madeira '+(l.aberto?'no meio dos abrigos':'num cercado')+': nasceu o fundo comum '+(f.id+1)+(l.group!=null?' de '+(G(s,l.group)?.name||'um grupo'):'')+'.',1,l.x,l.y);
          a.detail='Instalou o primeiro depósito do fundo comum.';
        }else{
          s.acc.input.w+=E.use(a,'w',need);
          f.level=min(6,f.level+1);f.builders.set(a.id,(f.builders.get(a.id)||0)+.5);tally(s,'landBox');
          s.emit('build',a.id,a.name+' instalou mais um depósito no fundo '+(f.id+1)+' (agora '+(f.level+1)+').',1,l.x,l.y);
          a.detail='Instalou mais um depósito de madeira no fundo.';
        }
        Social.contributed?.(s,a,f,1);
        return 1;
      }
      case 'fenceland':{
        const l=t.site;if(!l||l.dead)return 0;
        // Um turno de trabalho ergue até 3 trechos seguidos, enquanto houver material (meia unidade por trecho).
        let done=0,wall=false;
        for(let k=0;k<3;k++){
          const i=nextSeg(l);if(i<0)break;const h=l.fence.h[i],key=h<1?'w':'s',q=.5;
          if(CavernaUso.available(a,key)<q)break;
          s.acc.input[key]+=E.use(a,key,q);
          l.fence.h[i]=h+1;l.fence.next=(i+1)%l.fence.h.length;wall=h>=1;
          tally(s,h<1?'landFence':'landWall');if(l.aberto)tally(s,'fundoCerca');done++;
        }
        if(!done)return 0;
        const h=wall?1:0,fs=fenceStat(l);
        if(!l.fenced&&fs.frac>=1){l.fenced=true;tally(s,'landEnclosed');s.emit('build',a.id,a.name+' fechou o cercado de uma terra, deixando uma abertura.',1,l.x,l.y)}
        waterDisputes(s,l);
        a.detail='Ergueu um trecho de '+(h<1?'cerca':'muro')+' em volta da terra.';
        if(s.rng()<.08)s.emit('fence',a.id,a.name+' ergueu um trecho de '+(h<1?'cerca':'muro')+' na terra.',1,l.x,l.y);
        return 1;
      }
    }
    return 0;
  }
  function label(s,a,t){
    switch(t.kind){
      case 'claimland':return ['Marcando uma terra '+SIZES[t.idx].k,'fence'];
      case 'landrule':return ['Impondo '+RULES[t.rule]+' na terra','fence'];
      case 'commonize':return ['Abrindo o cercado a todos','fence'];
      case 'placebox':return t.reparo?['Consertando o depósito do fundo','build']:['Instalando um depósito de madeira '+(t.novo||t.site?.aberto?'para o fundo do grupo':'no cercado'),'build'];
      case 'fenceland':return ['Erguendo '+(t.site.fence.h[t.seg]<1?'cerca':'muro')+' na terra','fence'];
    }
    return ['Cuidando da terra','fence'];
  }
  // ---------- Acesso: o que a terra faz a quem não é de dentro ----------
  const waterBridge=s=>s.cfg.waterLandBridge!==0&&s.cfg.lands!==0&&s.cfg.agua!==0;
  const waterObject=o=>o.kind==='well'||o.kind==='ditch';
  function waterTerritories(s,o){
    if(o.kind!=='ditch'||!o.a||!o.b)return at(s,o.x,o.y);
    const dx=o.b.x-o.a.x,dy=o.b.y-o.a.y,n=dx*dx+dy*dy;
    return live(s).filter(l=>{const t=clamp(n?((l.x-o.a.x)*dx+(l.y-o.a.y)*dy)/n:0);return inside(l,o.a.x+t*dx,o.a.y+t*dy)});
  }
  function waterPreferred(s,a,o){
    if(!waterBridge(s)||!waterObject(o))return false;
    const last=o.tends?.get(a.id);
    return o.owner===a.id||o.builders?.has(a.id)||(last!=null&&s.frame-last<60*FPM);
  }
  function waterAllowed(s,a,o){
    if(!waterBridge(s)||waterPreferred(s,a,o))return true;
    return waterTerritories(s,o).every(l=>insider(s,l,a)||!(l.fenced||l.rules.noEntry||l.rules.excl));
  }
  function waterDisputes(s,l){
    if(!waterBridge(s)||!(l.fenced||l.rules.noEntry||l.rules.excl))return;
    const works=[...(s.wat?.wells||[]),...(s.wat?.ditches||[])];
    for(const w of works){
      if(w.dead||!waterTerritories(s,w).includes(l))continue;
      for(const [id,last] of w.users||[]){
        const a=s.all[id];if(!a||a.dead||s.frame-last>30*FPM||insider(s,l,a)||waterPreferred(s,a,w))continue;
        const key=w.uid+':'+id,disputes=l.waterDisputes??=new Set();if(disputes.has(key))continue;
        disputes.add(key);l.contested++;l.recog*=.85;
        const owner=s.all[l.owner];if(owner&&!owner.dead)Social.grudge(a,owner.id,.5);
        tally(s,'waterDisputes');s.emit('rule',id,a.name+' contestou a restrição de passagem para a água.',0,w.x,w.y);
      }
    }
  }
  function access(s,a,obj,mode){
    const out={cost:0,resist:0};
    if(!s.lands?.length||mode==='raid'||obj.x==null||obj.kind==='land')return out;
    if(waterPreferred(s,a,obj))return out;
    for(const l of waterBridge(s)&&waterObject(obj)?waterTerritories(s,obj):at(s,obj.x,obj.y)){
      if(l.fund!=null&&!(waterBridge(s)&&waterObject(obj))||obj.kind==='fund'||insider(s,l,a))continue;
      // Dever do dono (normasdono.js): passagem à noite ou a quem está fraco.
      if(typeof NormasDono!=='undefined'&&NormasDono.passa(s,a,l)||typeof RegraDono!=='undefined'&&RegraDono.tem(s,a,l))continue;
      const fs=fenceStat(l),d=defense(s,l);
      const fear=fenceFear(l,d,fs);
      // Muro baixo e incompleto se pula; a abertura continua passando.
      out.resist+=.8*fear;
      if(l.rules.fee)out.cost+=l.rules.fee*.9;
      if(l.rules.excl||l.rules.noEntry)out.cost+=.08+.1*(l.rules.noEntry?1:0);
      if(l.rules.avisa)out.cost+=.04;
      if(out.resist+out.cost>.25){if(!l.det.has(a.id))tally(s,'landDeter');l.det.set(a.id,s.frame)}
      // Quem reconhece o dono evita por conta própria (direito.js): custa, mas não conta como recuo por medo.
      if(typeof Direito!=='undefined')out.cost+=Direito.freio(s,a,l);
    }
    return out;
  }
  // Uso real de algo que está dentro de uma terra de outro: taxa, atrito e notícia.
  function used(s,a,obj,info){
    if(!s.lands?.length||obj.x==null||obj.kind==='land')return;
    if(waterPreferred(s,a,obj))return;
    for(const l of waterBridge(s)&&waterObject(obj)?waterTerritories(s,obj):at(s,obj.x,obj.y)){
      if(l.fund!=null&&!(waterBridge(s)&&waterObject(obj))||obj.kind==='fund'||insider(s,l,a))continue;
      if(typeof NormasDono!=='undefined'&&NormasDono.passa(s,a,l)){NormasDono.passou(s,a,l);continue}
      if(typeof RegraDono!=='undefined'){if(RegraDono.tem(s,a,l)){RegraDono.usou(s,a);continue}RegraDono.semAviso(s,a,l,obj)} // licença do dono (regradono.js)
      l.intr=min(6,l.intr+1);tally(s,'landTrespass');
      witnessLoss(s,l,a,info,obj);
      const owner=s.all[l.owner],pago0=l.paid;
      if(l.rules.fee&&owner&&!owner.dead){
        const fee=l.rules.fee;
        for(const k of ['f','w','s','g']){
          const x=min(fee,a.stock[k]||0);
          if(x>.05){a.stock[k]-=x;owner.stock[k]+=x;if(typeof Regras!=='undefined')Regras.flow?.(a,owner,k,x);l.paid+=x;tally(s,'landFeeUnits',x);tally(s,'landFeeN');break}
        }
      }
      if(l.rules.noEntry||l.rules.excl){
        l.breaches++;s.acc.violations++;tally(s,'landBreach');
        const seen=owners(s,l).filter(m=>dist(m,obj)<240);
        for(const m of seen){Social.observe(s,m,a.id,false,.9);Social.grudge(m,a.id,.5)}
      }
      if(typeof Direito!=='undefined')Direito.uso(s,a,l,l.paid>pago0,l.rules.noEntry||l.rules.excl);
    }
  }
  // Alvo de cláusula de conduta: {type:'land', uid?}: o ponto está dentro de uma terra (dessa, ou de outro dono).
  function target(s,a,t,site){
    if(t.type!=='land')return undefined;
    if(!site||site.x==null)return false;
    return at(s,site.x,site.y).some(l=>(t.uid==null||l.uid===t.uid)&&!insider(s,l,a));
  }
  // ---------- Por minuto: reconhecimento, posse sobre o que há dentro, abandono ----------
  function minute(s,acc){const m=Math.floor(s.frame/FPM);
    s.lands??=[];
    const pop=s.agents.length;
    for(const l of s.lands){
      if(l.dead)continue;
      const own=owners(s,l);
      // Um cercado com fundo comum continua de pé mesmo sem dono vivo.
      if(l.fund==null&&!l.commons){
        if(!own.length||(l.group!=null&&!G(s,l.group))){l.dead=true;tally(s,'landLost');continue}
        if(l.group==null&&s.all[l.owner]?.dead&&!(typeof TerraEstado!=='undefined'&&TerraEstado.escheat(s,l))){l.dead=true;tally(s,'landLost');continue}
      }else if(m%2===0){
        // Dentro do fundo a grama some: o chão é pisado e varrido.
        for(const c of s.world.cells)if(abs(c.x-l.x)<l.r&&hypot(c.x-l.x,c.y-l.y)<l.r&&(c.veg>0||c.vegMax>0)){c.veg=0;c.vegMax=0}
      }
      l.intr*=.96;if(l.lossSeen){for(const k of Object.keys(l.lossSeen)){l.lossSeen[k]*=.96;if(l.lossSeen[k]<1e-8)delete l.lossSeen[k]}l.lossN*=.96;l.lossPower*=.96}
      for(const [id,f] of l.det)if(s.frame-f>8*FPM)l.det.delete(id);
      // Reconhecimento: quantos de fora, entre os que estão por perto, recuam diante da defesa.
      let near=0;for(const b of s.agents)if(b.adult&&dist(b,l)<l.r+260&&!insider(s,l,b))near++;
      const raw=clamp(l.det.size/max(2,near*.6+1));
      const dead=[...l.guards].filter(x=>x.dead);for(const x of dead)l.guards.delete(x);
      l.recog=.75*l.recog+.25*raw;
      if(!l.seen&&l.recog>=.5){l.seen=true;tally(s,'landRecog');s.emit('rule',l.owner,'A terra de '+(l.group!=null?G(s,l.group).name:s.all[l.owner].name)+' passou a ser respeitada pelos vizinhos.',1,l.x,l.y)}
      if(l.seen&&l.recog<.2)l.seen=false;
    }
    // A cada 3 minutos, terra reconhecida vira posse sobre as árvores, jazidas e plantações que contém.
    if(m%3===0){
      const rec=s.lands.filter(l=>!l.dead&&l.recog>=.4);
      if(rec.length)for(const o of s.objects.values()){
        if(o.x==null||o.dead||o.removed||!(o.kind==='tree'||o.kind==='rock'||o.kind==='deposit'||o.kind==='plot'||o.kind==='device'))continue;
        for(const l of rec){
          if(!inside(l,o.x,o.y))continue;
          if(l.group!=null&&typeof Claims!=='undefined'){const go=Claims.gowner(s,o);if(!go||go.group!==l.group||go.strength<1.4)Claims.gclaim(s,o,l.group,.3*l.recog)}
          else if(l.group==null){const ow=s.all[l.owner];if(ow&&o.claims){const w=o.claims.get(l.owner)||0;if(w<1.6)Social.claim(s,ow,o,.25*l.recog)}}
          break;
        }
      }
    }
  }
  function summary(s){
    const L=live(s),t=T(s);
    return {terras:L.length,reconhecidas:L.filter(l=>l.seen).length,grupo:L.filter(l=>l.group!=null).length,
      cercadas:L.filter(l=>l.fenced).length,comRegra:L.filter(l=>Object.keys(l.rules).length).length,
      tamanhos:SIZES.map((z,i)=>z.k+':'+(t['landSize'+i]||0)).join(' '),invasoes:t.landTrespass||0,recuos:t.landDeter||0,taxas:+(t.landFeeUnits||0).toFixed(1)};
  }
  return {waterAllowed,waterPreferred,waterDisputes,gapAt,KINDS,SIZES,fundValue,wetSeg,RULES,HNAME,init,options,finish,label,access,used,target,minute,summary,at,insider,defense,fenceStat,fenceStep,fenceLossFlow,witnessLoss,openPoint,nseg,live,owners};
})();
