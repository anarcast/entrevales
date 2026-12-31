/* Redes de água simples, feitas por quem precisa delas. Nada nasce pronto.
     poço     cavado por quem vive num lugar cheio de gente (a água suja dá disenteria; health.js lê s.wellNear).
              Rende mais perto da água. Entope com o tempo e precisa de reparo de quem o usa;
     vala     (rede de irrigação) liga a margem de um rio ou lagoa a um conjunto de lotes plantados, segmento por segmento.
              Pronta, irriga os lotes do corredor (mais fertilidade). Assoreia e cai se ninguém a limpar.
   Quem planta ou mora ao lado tem motivo para construir e manter; quem não, não. O custo é madeira, pedra e trabalho.
   cfg.agua=0 desliga. Contadores s.tot.wat*. */
const Agua = (() => {
  'use strict';
  const {min,max,hypot,floor,round,ceil}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const FPM=120,EPS=1e-8;
  const KINDS=new Set(['digwell','tendwell','digditch','cleanditch']);
  const SEG=60,IRR=.3;
  const project=s=>Valor.on(s)&&s.cfg.valorAgua!==0;
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  const A=s=>s.wat??={wells:[],ditches:[],serial:0};
  const wells=s=>A(s).wells.filter(w=>!w.dead),ditches=s=>A(s).ditches.filter(d=>!d.dead);
  // Soma com o poço doméstico de works.js (s.wellNear anterior), em vez de substituí-lo.
  function init(s){A(s);const prev=s.wellNear;s.wellNear=(p,a)=>wellNear(s,p,a)||!!prev?.(p)}
  // Fronteira (Ostrom): quem o zelador excluiu (w.excl: id -> frame até o qual) não conta com o poço. a é opcional.
  const bridge=s=>s.cfg.waterLandBridge!==0&&s.cfg.lands!==0&&typeof Lands!=='undefined';
  const waterAllowed=(s,a,w)=>!bridge(s)||!a||Lands.waterAllowed(s,a,w);
  const semVez=(s,a,w)=>!!a&&!!w.divide&&PocoDividido.fora(s,a,w); // poço dividido entre dois grupos (#796)
  const wellNear=(s,p,a)=>A(s).wells.some(w=>!w.dead&&w.q>.35&&dist(w,p)<220&&!semVez(s,a,w)&&!(a&&(w.excl?.get(a.id)||0)>s.frame)&&waterAllowed(s,a,w));
  const have=(a,k)=>CavernaUso.available(a,k);
  const mine=(a,c)=>a.claims.has(c.uid)||c.crop?.planter===a.id;
  function myCells(s,a,R){
    const out=[];
    for(const c of s.world.cells){
      if(!c.arable||c.ditch||c.canal)continue;
      if(Math.abs(c.x-a.cave.x)>R||Math.abs(c.y-a.cave.y)>R)continue;
      if(mine(a,c))out.push(c);
    }
    return out;
  }
  // Ponto da margem mais próximo, procurando em 16 direções.
  // Vala só leva água para baixo ou no nível (MV-19): o lote e o caminho até ele não podem ficar acima da margem de onde ela sai. Vale também depois de alguém mudar a altura do chão.
  function desceAgua(s,src,c){
    const W=s.world;if(!W.novo||s.cfg.terraMexida===0)return true;
    const L=hypot(c.x-src.x,c.y-src.y)||1,D=(x,y)=>W.novo.degrauEm(x,y),at=d=>[src.x+(c.x-src.x)*d/L,src.y+(c.y-src.y)*d/L],nivel=max(D(src.x,src.y),D(...at(min(L,24))));
    for(let d=24;d<L;d+=24)if(D(...at(d))>nivel)return false;
    return D(c.x,c.y)<=nivel;
  }
  function source(s,p){
    const W=s.world;let best=null,bd=1e9;
    for(let k=0;k<16;k++){
      const ang=k/16*6.2832,cx=Math.cos(ang),cy=Math.sin(ang);
      for(let d=40;d<=520;d+=30){
        const x=p.x+cx*d,y=p.y+cy*d;
        if(x<20||y<20||x>W.w-20||y>W.h-20)break;
        if(W.bank(x,y)<10){if(d<bd){bd=d;best={x:round(x),y:round(y),d}}break}
      }
    }
    return best;
  }
  const stakeDitch=(s,a,d)=>{let n=0;for(const uid of d.cells){const c=s.objects.get(uid);if(c&&mine(a,c))n++}return min(1,n/4)};
  // Estimar a disenteria ambiental evitada: health.js expõe a cada dois minutos e o poço reduz a dose em 85%.
  function wellFlow(s,a,site,ctx,existing=null){
    let flow=0;const crowdByHome=new Map();
    const kin0=clamp(a.solidarity*(s.cfg.collective??1)),kin=existing&&typeof Zelo!=='undefined'?Zelo.peso(s,a,existing,kin0):kin0;
    for(const b of s.agents){
      if(b.dead||dist(b.cave,site)>=220||!waterAllowed(s,b,site)||(existing?.excl?.get(b.id)||0)>s.frame)continue;
      if(existing?wells(s).some(w=>w!==existing&&w.q>.35&&dist(w,b.cave)<220&&!(w.excl?.get(b.id)>s.frame)&&waterAllowed(s,b,w)):s.wellNear?.(b.cave,b))continue;
      if(!crowdByHome.has(b.cave))crowdByHome.set(b.cave,Health.waterCrowd(s,b.cave));
      const loss=Health.waterBurden(s,b,crowdByHome.get(b.cave));
      const gain=(k,n)=>ctx.gain?ctx.gain(k,n):n*(ctx.V[k]||0);
      const lostOutput=Object.entries(b.rate||{}).reduce((sum,[k,n])=>sum+gain(k,n*loss.work),0);
      flow+=(gain('f',loss.food)+lostOutput)*(b===a?1:kin);
    }
    return flow;
  }
  const wellLife=(s,q,lined,users)=>max(0,q-.35)/((lined?.0015:.003)+((s.cfg.wellRules??1)>0?.0003*min(30,users*1.5):0));
  // A vala acrescenta .3 à fertilidade. Só lotes cultivados ou reivindicados por agricultores entram no fluxo esperado.
  function ditchFlow(s,a,uids,ctx,d=null){
    const goods={};
    const kin0=clamp(a.solidarity*(s.cfg.collective??1)),kin=d&&typeof Zelo!=='undefined'?Zelo.peso(s,a,d,kin0):kin0;
    for(const uid of uids){
      const c=s.objects.get(uid);if(!c||c.canal)continue;
      const cr=c.crop,owner=cr?s.all[cr.planter]:null;
      if(!cr&&!mine(a,c))continue;
      const k=cr?.kind||'g',crop=Agro.CROPS[k];if(!crop)continue;
      if(!cr&&(!a.crops?.has(k)||have(a,k)<crop.seed))continue;
      const base=cr?.base??crop.y*.55*(s.cfg.prodG??1);
      const soil=1.35*(c.N??.7)/((c.N??.7)+.35);
      const climate=cr?.fitN?cr.fit/cr.fitN:Agro.fit(s,k,c);
      const delta=IRR*base*soil*(.25+.75*climate)*max(.15,1-.45*(c.pest||0));
      const growth=(s.cfg.growth??1)*(cr?.speed||crop.speed)*(s.grow?.(c)??1)*(.55+.45*(c.fert||.5));
      const cycle=1+5.5/max(.05,growth);
      const weight=mine(a,c)?1:owner&&!owner.dead?kin:0;
      goods[k]=(goods[k]||0)+weight*delta/cycle*(cr?1:.5);
    }
    return Object.entries(goods).reduce((sum,[k,n])=>sum+ctx.gain(k,n),0);
  }
  function ditchValue(s,a,ctx,site,uids,left){
    const turns=max(1,ceil(left/2)),wood=.4*left,stone=min(.2*left,have(a,'s'));
    // Vala comprida: do que passa de um dia de serviço, conta-se com os outros (RF-25).
    const chance0=min(1,(have(a,'w')+Valor.horizonte(s,a)*(a.rate?.w||0))/max(.4,wood)),chance=typeof TempoRegime!=='undefined'?TempoRegime.confia(s,a,chance0,1-1/turns):chance0;
    return Valor.projeto(s,a,{fluxoPorMin:ditchFlow(s,a,uids,ctx),vida:1/.012,turnosFaltam:turns,chanceTerminar:chance,
      custoMaterial:wood*(ctx.V.w||.3)+stone*(ctx.V.s||.3),custoTurno:ctx.work(.5)+.4*ctx.travel(site)});
  }
  function options(s,a,ctx){
    if(s.cfg.agua===0||!a.adult||a.pregnant)return;
    if(s.frame<(a.watAt||0))return;
    a.watAt=s.frame+floor(FPM*(.7+1.6*s.rng()));
    const W=s.world,V=ctx.V,disc=a.strategy?.discipline??.5;
    const wood=have(a,'w'),stone=have(a,'s');
    // 1. Poço onde há gente demais e nenhum poço por perto.
    // Madeira basta (revestimento de tábuas); pedra, se houver, dura mais.
    if(wood>=2&&!(bridge(s)?wellNear(s,a.cave,a):wellNear(s,a.cave))){
      let crowd=0;for(const b of s.agents)if(Math.abs(b.cave.x-a.cave.x)<180&&Math.abs(b.cave.y-a.cave.y)<180)crowd++;
      if(crowd>=6){
        const site={x:round(a.cave.x+(s.rng()-.5)*70),y:round(a.cave.y+14+s.rng()*22),kind:'spot',uid:'spotW'};
        const sick=a.ills?.disenteria?1:0;
        // Prevenir: a dose esperada pela aglomeração (health.js: .004 por pessoa acima de 8) e a fração de vizinhos doentes.
        let ill=0;for(const b of s.agents)if(b!==a&&Math.abs(b.cave.x-a.cave.x)<180&&Math.abs(b.cave.y-a.cave.y)<180&&b.ills?.disenteria)ill++;
        const risk=min(1,.004*max(0,crowd-8)*60+ill/max(1,crowd));
        // Madeira é obrigatória (2 tábuas); a pedra só revestiria e não entra no custo.
        const q=clamp(1.1-W.bank(site.x,site.y)/500,.25,1);
        const v=project(s)?Valor.projeto(s,a,{fluxoPorMin:wellFlow(s,a,site,ctx),vida:wellLife(s,q,stone>=1,crowd),custoMaterial:2*(V.w||.3)+(stone>=1?(V.s||.3):0),custoTurno:ctx.work(.6)+.4*ctx.travel(site)}):.55+.6*min(1,(crowd-6)/8)+.8*sick+.7*risk+.25*(a.solidarity??.5)+.25*disc-.25*(V.w||.3)-ctx.work(.6)-.4*ctx.travel(site);
        ctx.consider({kind:'digwell',site,t:.6},v);
      }
    }
    for(const w of wells(s)){
      if(w.q>.7||dist(a,w)>420)continue;
      const recent=s.frame-(w.users.get(a.id)??-1e9)<20*FPM;
      const near=dist(a.cave,w)<220;
      if(!recent&&!near)continue;
      // Quanto mais gente distinta bebe dele (últimos 30 min), mais vale cuidar: é informação que já existe, sem regra prévia (cfg.wellUsers=0 desliga).
      // Informação (uso ÷ manutenção): usuários além dos que cuidam pesam mais; se já há cuidadores, o valor cai.
      let served=0,carers=0;for(const [,f] of w.users)if(s.frame-f<30*FPM)served++;
      if(w.tends)for(const [,f] of w.tends)if(s.frame-f<60*FPM)carers++;
      const crowd=(s.cfg.wellUsers??1)*.35*min(1,max(0,served-1-2*carers)/6);
      let value=.1+.6*(1-w.q)+.4*(near?1:0)+.3*(w.owner===a.id?1:0)+crowd-ctx.work(.3)-.4*ctx.travel(w);
      if(project(s)){
        const people=s.agents.filter(b=>!b.dead&&dist(b.cave,w)<220).length,H=Valor.horizonte(s,a);
        const life=max(0,min(H,wellLife(s,min(w.q0,w.q+.3),w.lined,people))-min(H,wellLife(s,w.q,w.lined,people)));
        value=Valor.projeto(s,a,{fluxoPorMin:wellFlow(s,a,w,ctx,w),vida:life,custoTurno:ctx.work(.3)+.4*ctx.travel(w)});
      }
      if(w.divide)value+=PocoDividido.dever(s,a,w);
      ctx.consider({kind:'tendwell',site:w,t:.3},value);
    }
    // 2. Vala até os lotes de quem planta.
    const cells=myCells(s,a,300);
    if(cells.length>=3){
      const cen={x:cells.reduce((v,c)=>v+c.x,0)/cells.length,y:cells.reduce((v,c)=>v+c.y,0)/cells.length};
      const open=ditches(s).find(d=>!d.built&&dist(d.b,cen)<200);
      if(open){
        if(wood>=.4)ctx.consider({kind:'digditch',site:open.cur(),ditch:open,t:.5},project(s)?ditchValue(s,a,ctx,open.cur(),open.cells,open.n-open.done)*(typeof Zelo!=='undefined'?Zelo.fe(s,a,open):1):.6+.4*min(8,cells.length)/8*(1+open.done/open.n)+.7*min(1,(V.g||.3)*1.5)+.2*(a.solidarity??.5)-ctx.work(.5)-.4*ctx.travel(open.cur()));
      }else if(!ditches(s).some(d=>dist(d.b,cen)<200||d.cells.some(uid=>cells.some(c=>c.uid===uid)))&&wood>=.8){
        const src=source(s,cen);
        if(src&&src.d>=70&&src.d<=520){
          const segs=ceil(src.d/SEG);
          const near=[];
          for(const c of W.cells){if(!c.arable||c.ditch||c.canal)continue;
            // Lotes ao longo do corredor, perto do fim da vala.
            const t=((c.x-src.x)*(cen.x-src.x)+(c.y-src.y)*(cen.y-src.y))/max(1,src.d*src.d);
            if(t<.5||t>1.2)continue;
            const px=src.x+t*(cen.x-src.x),py=src.y+t*(cen.y-src.y);
            if(hypot(c.x-px,c.y-py)<55&&desceAgua(s,src,c))near.push(c.uid)}
          if(near.length>=3){
            const v=project(s)?ditchValue(s,a,ctx,src,near,segs):.5+.5*min(8,cells.length)/8+.7*min(1,(V.g||.3)*1.5)+.2*(a.strategy?.invent??.5)+.2*disc-.04*segs-ctx.work(.5)-.4*ctx.travel(src);
            ctx.consider({kind:'digditch',site:{x:src.x,y:src.y,kind:'spot',uid:'spotD'},plan:{src,cen,segs,cells:near},t:.5},v);
          }
        }
      }
    }
    // 3. Limpar vala em uso.
    for(const d of ditches(s)){
      if(!d.built||d.silt<.35||dist(a,d)>420)continue;
      const stake=stakeDitch(s,a,d);if(stake<=0)continue;
      const rate=.012*(1-.4*(d.lined||0)/max(1,d.n)),H=Valor.horizonte(s,a);
      const life=max(0,min(H,(1-max(0,d.silt-.4))/rate)-min(H,(1-d.silt)/rate));
      ctx.consider({kind:'cleanditch',site:d,t:.4},project(s)?Valor.projeto(s,a,{fluxoPorMin:ditchFlow(s,a,d.cells,ctx,d),vida:life,custoTurno:ctx.work(.4)+.4*ctx.travel(d)}):.1+.6*d.silt+.5*stake+.2*(d.owner===a.id?1:0)-ctx.work(.4)-.4*ctx.travel(d));
    }
  }
  function applyIrrigation(s,d){
    let n=0;
    for(const uid of d.cells){const c=s.objects.get(uid);if(!c||c.ditch||c.canal)continue;c.ditch=d.uid;c.irrig=(c.irrig||0)+IRR;c.fert+=IRR;n++}
    d.irrigated=n;tally(s,'watCells',n);
  }
  function removeIrrigation(s,d){
    for(const uid of d.cells){const c=s.objects.get(uid);if(!c||c.ditch!==d.uid)continue;c.ditch=null;c.irrig=max(0,(c.irrig||0)-IRR);c.fert=max(.12,c.fert-IRR)}
  }
  function finish(s,a,t){
    const E=s.econ;
    if(t.kind==='digwell'){
      if((bridge(s)?wellNear(s,t.site,a):wellNear(s,t.site))||have(a,'w')<2)return 0;
      const lined=have(a,'s')>=1;
      s.acc.input.w+=E.use(a,'w',2);if(lined)s.acc.input.s+=E.use(a,'s',1);
      const q=clamp(1.1-s.world.bank(t.site.x,t.site.y)/500,.25,1);
      const w={id:A(s).serial++,uid:'W'+A(s).serial,kind:'well',lined,x:round(t.site.x),y:round(t.site.y),q,q0:q,owner:a.id,born:s.frame,users:new Map([[a.id,s.frame]]),dead:false,claims:new Map(),guards:new Set(),crew:0};
      s.register(w);A(s).wells.push(w);Social.claim?.(s,a,w,1);
      tally(s,'watWells');
      s.emit('build',a.id,a.name+' cavou um poço'+(q<.5?' (de pouca água)':'')+'.',1,w.x,w.y);
      a.detail='Cavou um poço.';return 1;
    }
    if(t.kind==='tendwell'){
      const w=t.site;if(!w||w.dead)return 0;
      w.q=min(w.q0,w.q+.3);w.users.set(a.id,s.frame);tally(s,'watTend');
      // Retorno e informação: quem cuida entra na lista de cuidadores (base do zelador) e volta a ser admitido.
      (w.tends??=new Map()).set(a.id,s.frame);w.excl?.delete(a.id);w.warn?.delete(a.id);if(w.divide)PocoDividido.limpou(s,a,w);a.detail='Limpou o poço.';if(typeof Zelo!=='undefined')Zelo.fez(s,a,w);return 1;
    }
    if(t.kind==='digditch'){
      let d=t.ditch;
      if(!d&&t.plan){
        const p=t.plan;
        if(ditches(s).some(x=>dist(x.b,p.cen)<160))return 0;
        d={id:A(s).serial++,uid:'V'+A(s).serial,kind:'ditch',a:{x:p.src.x,y:p.src.y},b:{x:round(p.cen.x),y:round(p.cen.y)},n:p.segs,done:0,built:false,silt:0,cells:p.cells,owner:a.id,born:s.frame,dead:false,
          x:round((p.src.x+p.cen.x)/2),y:round((p.src.y+p.cen.y)/2),claims:new Map(),guards:new Set(),crew:0,users:new Map(),irrigated:0,builders:new Set()};
        d.cur=()=>{const k=min(d.n,d.done+.5)/d.n;return {x:d.a.x+(d.b.x-d.a.x)*k,y:d.a.y+(d.b.y-d.a.y)*k,kind:'spot',uid:'spotD'}};
        s.register(d);A(s).ditches.push(d);tally(s,'watDitches');
        s.emit('build',a.id,a.name+' começou a abrir uma vala de irrigação.',1,d.x,d.y);
      }
      if(!d||d.dead||d.built)return 0;
      let k=0;
      while(k<2&&d.done<d.n&&have(a,'w')>=.4){
        s.acc.input.w+=E.use(a,'w',.4);
        // Uma pedra a cada trecho reveste a vala e a faz assorear mais devagar.
        if(have(a,'s')>=.2){s.acc.input.s+=E.use(a,'s',.2);d.lined=(d.lined||0)+1}
        d.done++;k++;tally(s,'watSegs');
      }
      if(!k)return 0;
      d.builders.add(a.id);
      if(d.done>=d.n){
        d.built=true;applyIrrigation(s,d);Social.claim?.(s,a,d,1);
        tally(s,'watBuilt');tally(s,'watBuilders',d.builders.size);
        s.emit('build',a.id,a.name+' e outros terminaram uma vala que irriga '+d.irrigated+' lotes.',1,d.x,d.y);
      }
      a.detail='Abriu um trecho da vala ('+d.done+' de '+d.n+').';return 1;
    }
    if(t.kind==='cleanditch'){
      const d=t.site;if(!d||d.dead)return 0;
      d.silt=max(0,d.silt-.4);d.users.set(a.id,s.frame);if(bridge(s))(d.tends??=new Map()).set(a.id,s.frame);tally(s,'watClean');a.detail='Limpou a vala.';if(typeof Zelo!=='undefined')Zelo.fez(s,a,d);return 1;
    }
    return 0;
  }
  function label(s,a,t){
    return t.kind==='digwell'?['Cavando um poço','build']:t.kind==='tendwell'?['Limpando o poço','build']:t.kind==='digditch'?['Abrindo uma vala','build']:['Limpando a vala','build'];
  }
  function minute(s,acc){
    if(s.cfg.agua===0)return;
    for(const w of wells(s)){
      w.q=max(0,w.q-(w.lined?.0015:.003));
      if((s.cfg.wellRules??1)>0){
        // Escopo (extração finita): cada usuário recente gasta um pouco da água; o poço lotado se esgota mais depressa.
        // Congruência provisão↔apropriação (Ostrom 2, SPEC #226 §20.1): quem cuidou nos últimos 60 min pesa metade; quem só usa pesa uma vez e meia.
        let users=0;for(const [id,f] of w.users)if(s.frame-f<30*FPM&&!(w.excl?.get(id)>s.frame)){const t=w.tends?.get(id);users+=(t!=null&&s.frame-t<60*FPM)?.5:1.5}
        w.q=max(0,w.q-.0003*min(30,users));
        // Posição e monitoramento: zelador = quem cuidou por último (rotativo, vigia sem custo ao usar). Em escassez, avisa e depois exclui por 30 min quem usa e nunca cuida.
        if(s.frame%(FPM*4)===0&&w.tends&&w.q<.55&&users>=3){
          let g=null,gf=-1;for(const [id,f] of w.tends)if(f>gf&&s.frame-f<60*FPM&&s.all[id]&&!s.all[id].dead){gf=f;g=id}
          w.guard=g;
          if(g!=null){
            for(const [id,f] of w.users){
              if(id===g||s.frame-f>=30*FPM||(w.excl?.get(id)>s.frame))continue;
              const last=w.tends.get(id);if(last!=null&&s.frame-last<60*FPM)continue;
              const ag=s.all[id];if(!ag||ag.dead||w.divide&&PocoDividido.protege(s,ag,w)||(s.all[g].ties.get(id)||0)>=.3)continue;
              w.warn??=new Map();w.excl??=new Map();
              if(w.warn.has(id)){w.excl.set(id,s.frame+30*FPM);w.warn.delete(id);tally(s,'watExcl');s.emit('rule',g,s.all[g].name+' vetou o poço a '+ag.name+', que usa sem cuidar.',0,w.x,w.y)}
              else{w.warn.set(id,s.frame);tally(s,'watWarn')}
            }
          }
        }
      }
      // Usado por quem mora perto: registra.
      for(const a of s.agents)if(!a.dead&&dist(a.cave,w)<220&&s.frame%(FPM*4)===0){
        if(bridge(s)&&(!waterAllowed(s,a,w)||(w.excl?.get(a.id)||0)>s.frame))continue;
        w.users.set(a.id,s.frame);if(bridge(s)&&w.q>.35)Lands.used(s,a,w,{});
        // Quem bebe dele conta como quem usa a obra: é o que os desenhos de pacto (acesso, guarda) consultam em a.usage (social.js:nearestClaim). cfg.wellPact=0 desliga.
        if((s.cfg.wellPact??1)>0)a.usage.set(w.uid,(a.usage.get(w.uid)||0)*.9+1)}
      if(w.q<=0){w.dead=true;s.objects.delete(w.uid);tally(s,'watWellLost')}
    }
    for(const d of ditches(s)){
      if(!d.built)continue;
      if(bridge(s)){
        const users=new Set();let irrigated=0;
        for(const uid of d.cells){
          const c=s.objects.get(uid);if(!c||c.canal||c.ditch&&c.ditch!==d.uid)continue;
          const a=s.all[c.crop?.planter];const sobe=!desceAgua(s,d.a,c),allowed=!sobe&&(!a||a.dead||waterAllowed(s,a,d));if(sobe)tally(s,'valaMorro');
          if(allowed){
            if(c.ditch!==d.uid){c.ditch=d.uid;c.irrig=(c.irrig||0)+IRR;c.fert+=IRR}
            irrigated++;if(a&&!a.dead)users.add(a);
          }else if(c.ditch===d.uid){c.ditch=null;c.irrig=max(0,(c.irrig||0)-IRR);c.fert=max(.12,c.fert-IRR)}
        }
        d.irrigated=irrigated;
        if(s.frame%(FPM*4)===0)for(const a of users){d.users.set(a.id,s.frame);Lands.used(s,a,d,{})}
      }
      d.silt=min(1,d.silt+.012*(1-.4*(d.lined||0)/max(1,d.n)));tally(s,'watDitchMin');
      if(d.silt>=1){d.dead=true;removeIrrigation(s,d);s.objects.delete(d.uid);tally(s,'watDitchLost');s.emit('destroy',d.owner,'Uma vala de irrigação assoreou e deixou de funcionar.',0,d.x,d.y)}
    }
  }
  function summary(s){
    const t=s.tot||{};
    return {disputasAgua:t.waterDisputes||0,pocos:wells(s).length,pocosCavados:t.watWells||0,pocosPerdidos:t.watWellLost||0,avisosPoco:t.watWarn||0,vetosPoco:t.watExcl||0,reparosPoco:t.watTend||0,
      valas:ditches(s).length,valasIniciadas:t.watDitches||0,valasProntas:t.watBuilt||0,trechos:t.watSegs||0,lotesIrrigados:t.watCells||0,limpezas:t.watClean||0,valasPerdidas:t.watDitchLost||0,
      construtoresPorVala:t.watBuilt?+((t.watBuilders||0)/t.watBuilt).toFixed(1):0};
  }
  return {KINDS,init,options,finish,label,minute,summary,wellNear,wells,ditches};
})();
