/* Agricultura.
   Cada lote tem fertilidade mineral escondida (Nature), nitrogênio, matéria orgânica e uma carga de pragas
   por cultura. Seis culturas vêm de plantas silvestres: grãos, feijão, raízes, frutas de horta, pimenta e ervas.
   Cada uma tem clima preferido, exigência de nitrogênio e tempo de crescimento; o feijão devolve nitrogênio ao solo.
   Uma roça é um conjunto de lotes vizinhos semeados de uma vez:
   - monocultura poupa trabalho (escala) mas acumula pragas, que se espalham entre lotes iguais e voltam
     quando se repete a cultura no mesmo lote;
   - policultura dá mais trabalho, mas lotes vizinhos diferentes se protegem e o feijão aduba os vizinhos;
   - rotação limpa as pragas; pousio recupera o solo; esterco e composto repõem nitrogênio;
   - quem tem um boi domesticado ara roças maiores.
   Sementes: planta-se com parte da colheita guardada. Quem cultiva a mesma planta por muito tempo seleciona
   sementes melhores e mais adaptadas ao lugar; vizinhos trocam sementes ao ver uma boa colheita.
   Nada disso é sabido pelos agentes: eles comparam colheitas com o que esperavam e ajustam suas crenças
   sobre cada cultura, sobre misturar ou não e sobre adubar. */
const Agro = (() => {
  'use strict';
  const {min,max,exp,sqrt,abs,floor,log1p}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const FPM=120;
  // T, R: temperatura e chuva preferidas · need: nitrogênio exigido (negativo: fixa) · speed: ritmo de crescimento
  // y: rendimento por lote na fertilidade 1 · seed: semente por lote · wild: depósito silvestre de origem.
  const CROPS={
    g:{name:'trigo',T:.5,R:.5,need:.32,speed:1,y:2.6,seed:.3,wild:'g'},
    y:{name:'feijão',T:.55,R:.5,need:-.22,speed:1.15,y:1.9,seed:.3,wild:'y'},
    r:{name:'mandioca',T:.7,R:.55,need:.15,speed:.75,y:3.2,seed:.35,wild:'r',hardy:true},
    f:{name:'horta de frutas',T:.6,R:.6,need:.22,speed:1.25,y:2.2,seed:.25,wild:null},
    q:{name:'pimenta',T:.75,R:.55,need:.2,speed:.9,y:1,seed:.15,wild:'q'},
    z:{name:'ervas',T:.45,R:.55,need:.08,speed:1.3,y:1.1,seed:.15,wild:'z'}
  };
  const KEYS=Object.keys(CROPS);
  function init(s){
    const W=s.world,cols=max(...W.cells.map(c=>c.c))+1;
    s.agro={cols,blights:0,sown:0,mixed:0,mono:0,fertilized:0,composted:0,learned:0};
    for(const c of W.cells){if(!c.arable)continue;c.N=.55+.35*min(1.5,c.base);c.org=.5;c.pest=0;c.lastCrop=null}
    for(const a of s.agents)prep(s,a,true);
  }
  function prep(s,a,first=false){
    if(a.crops)return;
    a.crops=new Set(['g']);if(first&&s.rng()<.5)a.crops.add('f');
    // Crenças: rendimento relativo de cada cultura, ganho de misturar, ganho de adubar. Qualidade das sementes.
    a.cropB={};a.mixB=0;a.mixN=0;a.adB=.1;a.adN=0;a.seedQ={};
    const m=s.all[a.mother];if(m?.seedQ)for(const k in m.seedQ)a.seedQ[k]=m.seedQ[k]*.95;
    if(m?.crops)for(const k of m.crops)a.crops.add(k);
  }
  const neighbors=(s,c)=>{const W=s.world,C=s.agro.cols,out=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const x=W.cells[(c.r+dr)*C+(c.c+dc)];if(x&&abs(x.c-c.c)<=1)out.push(x)}return out};
  const stock=(a,k)=>CavernaUso.available(a,k);
  function fit(s,k,c){
    const C=CROPS[k],cl=typeof Climate!=='undefined'?Climate.at(s,c.x,c.y):{temp:.5,rain:.5};
    const w=C.hardy?.45:.3;
    const rain=cl.rain+(typeof ForcaMotriz!=='undefined'&&ForcaMotriz.on(s)?c.liftWater||0:0);
    return exp(-Math.pow((cl.temp-C.T)/w,2))*(1-exp(-rain/(C.hardy?.15:.3)));
  }
  const ox=(s,a)=>s.world.animals.some(n=>!n.dead&&!n.wild&&n.tamer===a.id&&Nature.SPECIES[n.species]?.draft);
  // ---------- Escolha ----------
  // Colheita sem viagem perdida: antes, varios iam a mesma roca e a maioria chegava depois de colhida. Quem escolhe colher desconta o que os que ja
  // estao a caminho (ou tem a colheita na fila) conseguem carregar; e quem vai a uma roca que ficou sem nada maduro desiste no caminho.
  // cfg.colheitaAviso=0 volta ao antigo. s.tot.colheitaDesistida = viagens abandonadas.
  const maduro=c=>c.crop&&c.crop.growth>=1;
  function prometido(s,a,cells){
    let n=0;
    for(const b of s.agents){
      if(b===a||b.dead)continue;
      if([b.task,...b.queue].some(t=>t?.kind==='harvest'&&t.cells.some(c=>cells.includes(c))))n+=max(0,s.econ.hand(b)-s.econ.load(b.stock));
    }
    return n;
  }
  function every10(s){
    if(s.cfg.colheitaAviso===0)return;
    for(const a of s.agents){
      const velha=t=>t?.kind==='harvest'&&!t.cells.some(maduro);
      for(let i=a.queue.length-1;i>=0;i--)if(velha(a.queue[i]))a.queue.splice(i,1);
      if(velha(a.task)&&a.task.phase==='walk'){s.release(a,a.task);a.task=null;const T=s.tot??={};T.colheitaDesistida=(T.colheitaDesistida||0)+1}
    }
  }
  function options(s,a,ctx){
    prep(s,a);if(!a.adult)return;
    const W=s.world,E=s.econ,hoe=E.toolTier(a,'hoe'),plow=ox(s,a);
    const seeds=KEYS.filter(k=>a.crops.has(k)&&stock(a,k)>=CROPS[k].seed*.9);
    if(seeds.length){
      // Lotes livres perto de casa, do que se acredita mais fértil para o menos.
      const cand=[];
      for(const c of W.cells){
        if(!c.arable||c.crop||c.removed)continue;
        const d=dist(a.cave,c);if(d>300)continue;
        if(c.block?.some(o=>!o.removed))continue;
        const owner=[...c.claims].find(([id,v])=>v>.5&&id!==a.id);if(owner&&!a.claims.has(c.uid))continue;
        const b=s.econ.believed?.(a,c)||{fert:.95,known:false};
        cand.push({c,d,b:b.fert+(b.known?0:.1*a.boldness)});
      }
      cand.sort((p,q)=>(q.b-q.d/400)-(p.b-p.d/400));
      for(const {c} of cand.slice(0,3)){
        // A roça cresce em volta do lote escolhido, limitada pelas sementes e pela força (arado de boi dobra).
        const maxN=plow?6:hoe?4:3;
        const field=[c];
        for(const x of neighbors(s,c)){if(field.length>=maxN)break;if(x.arable&&!x.crop&&!(x.block?.some(o=>!o.removed))&&![...x.claims].some(([id,v])=>v>.5&&id!==a.id))field.push(x)}
        const val=k=>{const C=CROPS[k],qy=a.seedQ[k]||1,cb=a.cropB[k]??1;return C.y*qy*cb*(ctx.V[k]||.3)};
        const rank=seeds.slice().sort((p,q)=>val(q)-val(p));
        // Duas formas de ocupar a roça: uma cultura só, ou culturas alternadas.
        const plans=[{mix:false,crops:field.map(()=>rank[0])}];
        if(rank.length>1)plans.push({mix:true,crops:field.map((_,i)=>rank[i%min(3,rank.length)])});
        for(const P of plans){
          const need={};P.crops.forEach(k=>need[k]=(need[k]||0)+CROPS[k].seed);
          let n=field.length;while(n>1&&Object.entries(need).some(([k,x])=>stock(a,k)<x)){const k=P.crops[n-1];need[k]-=CROPS[k].seed;n--}
          if(Object.entries(need).some(([k,x])=>stock(a,k)<x-1e-9))continue;
          const cells=field.slice(0,n),crops=P.crops.slice(0,n);
          const fertB=cells.reduce((v,x)=>v+(s.econ.believed?.(a,x)?.fert??.95),0)/n;
          let exp0=0;crops.forEach(k=>exp0+=val(k)*.55);exp0*=fertB*(.75+.25*min(1,(1+.3*hoe)))*(s.cfg.prodG??1);
          // A crença sobre misturar decide; a dúvida dá um pequeno bônus de experimentar.
          if(P.mix)exp0*=1+a.mixB+.6*(a.curiosity||.6)/sqrt(1+a.mixN);
          // Trabalho: escala na monocultura, mais trabalho na mistura; arado e enxada aliviam.
          const t=min(1.2,(.3+(P.mix?.17:.13)*n)*(plow?.6:1)*(hoe?.85:1)*(typeof Mata!=='undefined'?1+cells.reduce((v,x)=>v+Mata.limpa(s,x),0)/n:1));
          const seedCost=Object.entries(need).reduce((v,[k,x])=>v+x*(ctx.V[k]||.3),0);
          // Valor da roça na escala das outras tarefas (R1-4, #509): o teto de .6*log1p(x)*2 (~1,95) ficava abaixo da média (~3) e quase ninguém plantava.
          // Agora o valor é max(1,2·log1p(x), .8·x), com a saciedade aplicada ao estoque futuro (comida já guardada) e não à safra inteira. cfg.roca=0 volta à fórmula antiga.
          let base0=.6*log1p(exp0)*2;
          if(s.cfg.roca!==0){const fs=Economy.FOOD.reduce((q,k)=>q+(a.stock[k]||0)+(a.cave?.stock?.[k]||0),0);base0=(s.cfg.rocaK??.75)*max(1.2*log1p(exp0),.8*exp0)/(1+fs/(s.cfg.rocaSac??14))}
          const espera=crops.reduce((v,k)=>v+5.5/(CROPS[k].speed*max(.1,s.cfg.growth??1)),0)/n;
          base0*=Valor.desconto(s,a,espera);
          const v=base0*(typeof Lavoura!=='undefined'?Lavoura.plantFactor(s,a,cells):1)-ctx.work(t)-seedCost*.6-ctx.travel(c)+(a.claims.has(c.uid)?.1:0)+(typeof Quinhao!=='undefined'?Quinhao.plant(s,a,cells):0);
          if(!(c.noPlantUntil>s.frame))ctx.consider({kind:'plant',site:c,cells,crops,mix:P.mix,t,r:crops[0]},v);
        }
      }
    }
    // Colheita: o que está maduro.
    let h=0;
    for(const c of W.cells){
      if(!c.crop||c.crop.growth<1||h>=3)continue;
      const d=dist(a,c);if(d>420)continue;
      const k=c.crop.kind||'g',acc=ctx.access(c);
      const cells=[c,...neighbors(s,c).filter(x=>x.crop&&x.crop.growth>=1&&x.crop.planter===c.crop.planter)].slice(0,6);
      const resta=cells.reduce((v,x)=>v+x.crop.yield,0)-(s.cfg.colheitaAviso===0?0:prometido(s,a,cells));
      if(resta<=.3)continue;
      h++;
      const out=min(ctx.free,resta);
      // Mutirão (SPEC §23, #93): colher a lavoura madura de um aliado (laço > .35, mesmo grupo ou parente) rende a parte do dia trabalhado (40%)
      // e o resto vai ao dono: quem ajuda ganha um pouco menos que colhendo o próprio, mas ganha o laço e vira credor de ajuda na sua colheita.
      // cfg.mutirao=0 desliga.
      const ally=helper(s,a,c.crop.planter);
      const mut=ally?.4*ctx.gain(k,out)*(ctx.keep?ctx.keep(k):1):null;
      const urg=typeof Lavoura!=='undefined'&&s.cfg.lavouraRisco!==0?Lavoura.harvestFactor(c):1;
      ctx.consider({kind:'harvest',site:c,cells,r:k,t:.2+.08*cells.length,acc,mutirao:ally?c.crop.planter:undefined},(mut!=null?mut*urg+.1*ally-ctx.work(.2+.08*cells.length)-ctx.travel(c):acc.chance*ctx.gain(k,out)*(ctx.keep?ctx.keep(k):1)*urg-ctx.work(.2+.08*cells.length)-ctx.travel(c)-acc.cost));
    }
    // Adubar a roça inteira de uma vez (lotes próprios em crescimento). Folha amarela e planta fraca mostram
    // a terra cansada: o ganho esperado é maior onde o vigor da planta é baixo (o vigor reflete o nitrogênio, com ruído).
    const adHave=stock(a,'ad'),explore=.35*(a.curiosity||.6)/sqrt(1+a.adN);
    if(adHave>=.5){
      for(const c of W.cells){
        if(!c.crop||c.crop.planter!==a.id||c.crop.fertil||c.crop.growth>.6)continue;
        const field=[c,...neighbors(s,c).filter(x=>x.crop&&x.crop.planter===a.id&&!x.crop.fertil&&x.crop.growth<=.6)].slice(0,max(1,floor(adHave)));
        let gain=0;
        for(const x of field){const vigor=clamp(x.N+.15*(s.rng()-.5),.05,1.5);gain+=(a.adB+explore)*x.crop.yield*clamp(1.3-vigor,.1,1.2)*1.6}
        const k=c.crop.kind||'g';
        ctx.consider({kind:'fertilize',site:c,cells:field,t:.12+.06*field.length},ctx.gain(k,gain)-.5*field.length*(ctx.V.ad||.1)-ctx.work(.12+.06*field.length)-ctx.travel(c));
        break;
      }
    }
    // Compostar folhas, junco, palha e frutas passadas para a próxima adubação. Quem tem roça e acredita
    // (ou tem curiosidade de testar) junta um monte de uma vez.
    if((a.planted||[...W.cells].some(c=>c.crop?.planter===a.id))&&adHave<3){
      // Matéria: folhas e junco guardados, restos de comida, ou serrapilheira juntada no chão da mata mais próxima.
      // O composto melhora a terra por várias safras (matéria orgânica), por isso vale mais que uma colheita.
      const myCells=W.cells.filter(c=>c.crop?.planter===a.id).length;
      const worth=n=>(a.adB+explore)*min(n*.8,max(1,myCells))*1.1*(ctx.V.g||.5)*1.6*2;
      const src=['v','j','f','g'].filter(k=>stock(a,k)-(a.seedKeep?.[k]||0)>=1).sort((p,q)=>(ctx.V[p]||.1)-(ctx.V[q]||.1))[0];
      if(src){
        const n=min(3,floor(stock(a,src)-(a.seedKeep?.[src]||0)));
        ctx.consider({kind:'compost',site:a.cave,r:src,n,t:.2+.05*n},worth(n)-n*(ctx.V[src]||.1)*.7-ctx.work(.2+.05*n)-ctx.travel(a.cave)*.4);
      }
      let tree=null,td=260;
      for(const t of W.trees)if(!t.removed&&abs(t.x-a.cave.x)<td&&abs(t.y-a.cave.y)<td){const d=dist(t,a.cave);if(d<td){td=d;tree=t}}
      if(tree)ctx.consider({kind:'compost',site:tree,r:null,n:2.5,t:.45},worth(2.5)-ctx.work(.45)-ctx.travel(tree));
    }
  }
  // Valor das sementes e do adubo; guarda de sementes (não se come a semente da próxima roça).
  function values(s,a,V,st){
    if(!a.crops)return;
    a.seedKeep??={};
    for(const k of a.crops){
      const want=CROPS[k].seed*(ox(s,a)?6:3);
      a.seedKeep[k]=want;
      if(st(a,k)<want)V[k]=max(V[k]||0,.35+.25*(a.cropB[k]??1));
    }
    V.ad=max(V.ad||0,(.05+1.2*a.adB)*exp(-st(a,'ad')/3));
  }
  // ---------- Execução ----------
  const KINDS=new Set(['plant','harvest','fertilize','compost']);
  function label(s,a,t){
    if(t.kind==='plant'){const ks=[...new Set(t.crops)].map(k=>CROPS[k].name);return [(t.cells.length>1?'Semeando uma roça de ':'Semeando ')+ks.join(', ')+(t.cells.length>1?' ('+t.cells.length+' lotes)':''),'plant']}
    if(t.kind==='harvest')return ['Colhendo '+CROPS[t.r]?.name,'grain'];
    if(t.kind==='fertilize')return ['Adubando a roça','plant'];
    if(t.kind==='compost')return ['Fazendo composto','plant'];
  }
  function finish(s,a,t){
    const m=s.acc,E=s.econ;
    if(t.kind==='plant'){
      let n=0;
      for(let i=0;i<t.cells.length;i++){
        const c=t.cells[i],k=t.crops[i],C=CROPS[k];
        if(c.crop||!E.contest(s,a,{...t,site:c}))continue;
        if(stock(a,k)<C.seed*.5)continue;
        const x=E.use(a,k,C.seed);m.input[k]+=x;
        // Pragas: voltam se se repete a cultura no lote; a rotação as limpa.
        c.pest=c.lastCrop===k?min(1.5,c.pest+.3):c.pest*.3;c.lastCrop=k;
        const hoe=E.toolTier(a,'hoe');
        const base=C.y*(1+.35*hoe)*(s.cfg.prodG??1)*E.sk(a,'g')*(a.seedQ[k]||1);
        c.crop={planter:a.id,sown:s.frame,growth:0,yield:base*c.fert,base,kind:k,good:k,speed:C.speed,mix:t.mix,fit:0,fitN:0};
        Social.claim(s,a,c,1);n++;
      }
      if(!n){a.detail='Não conseguiu semear.';return 0}
      m.planted+=n;a.planted=true;s.agro.sown+=n;t.mix?s.agro.mixed+=n:s.agro.mono+=n;
      a.exp.g=(a.exp.g||0)+.2*n;
      if(n>=3&&s.rng()<.15)s.emit('plant',a.id,a.name+' semeou uma roça de '+n+' lotes'+(t.mix?' com culturas misturadas':' de '+CROPS[t.crops[0]].name)+'.',1);
      a.detail='Semeou '+n+' lote'+(n>1?'s':'')+'.';a.lastObj=t.site;
      return n;
    }
    if(t.kind==='harvest'){
      let got=0,total=0;const room=()=>max(0,E.hand(a)-E.load(a.stock));
      for(const c of t.cells){
        const cr=c.crop;if(!cr||cr.growth<1)continue;
        if(c!==t.site&&!E.contest(s,a,{...t,site:c}))continue;
        if(room()<=.05)break;
        const k=cr.kind||'g',C=CROPS[k]||CROPS.g;
        // Rendimento real: fertilidade, nitrogênio, clima vivido, pragas, vizinhos diferentes e o feijão ao lado.
        const nb=neighbors(s,c),kinds=new Set(nb.filter(x=>x.crop&&x.crop.kind!==k).map(x=>x.crop.kind));
        const same=nb.filter(x=>x.crop&&x.crop.kind===k).length;
        const Nr=1.35*c.N/(c.N+.35);
        const climate=cr.fitN?cr.fit/cr.fitN:fit(s,k,c);
        const pest=clamp(.45*c.pest+.06*same-.12*kinds.size,0,.85);
        const mix=1+.1*min(3,kinds.size);
        const y=max(0,cr.base*c.fert*Nr*(.25+.75*climate)*(1-pest)*mix*(1+.25*(c.org-.5)));
        const x=min(room(),y);
        E.produce(s,a,k,x);got+=x;total+=y;
        // Solo: a cultura tira nitrogênio (o feijão põe), a fertilidade mineral também se gasta.
        c.N=clamp(c.N-C.need*(y/max(.5,cr.base)),.05,1.8);
        c.fert=max(.12,c.fert*(1-.05*(s.cfg.ecology??1)*max(0,C.need)/.3));
        c.pest=min(1.5,c.pest+.05*same);
        c.crop=null;m.harvested++;
        // Aprendizado: rendimento observado contra o esperado pela crença sobre o lote.
        const bel=E.believed(a,c).fert,ratio=y/max(.2,cr.base);
        s.econ.learnPlot?.(a,c,ratio);
        for(const b of s.agents)if(b!==a&&dist(b,c)<110){s.econ.learnPlot?.(b,c,ratio,.5)}
        const rel=ratio/max(.2,bel);
        a.cropB[k]=(a.cropB[k]??1)*.8+.2*rel;
        if(cr.mix!=null){a.mixN++;a.mixB+=((cr.mix?1:-1)*(rel-1)*.5-a.mixB)/min(12,a.mixN)}
        if(cr.fertil){a.adN++;a.adB+=(.4*(rel-1)+.15-a.adB)/min(10,a.adN)}
        // Seleção de sementes: quem guarda as sementes da própria roça melhora a linhagem aos poucos.
        if(cr.planter===a.id)a.seedQ[k]=min(1.7,(a.seedQ[k]||1)+.025*clamp(rel,.5,1.6));
        for(const b of s.agents)if(b!==a&&b.crops&&dist(b,c)<120&&s.rng()<.15){
          if(!b.crops.has(k)){b.crops.add(k);s.agro.learned++}
          b.seedQ[k]=max(b.seedQ[k]||1,.9*(a.seedQ[k]||1));
        }
      }
      if(!got){a.detail='A colheita não estava mais lá.';return 0}
      if(t.mutirao!=null&&t.mutirao!==a.id){
        const o=s.all[t.mutirao],T=s.tot??={};
        if(o&&!o.dead&&helper(s,a,o.id)){
          const dono=E.use(a,t.r,.6*got);
          if(dono>0){o.stock[t.r]=(o.stock[t.r]||0)+dono;T.mutiraoDias=(T.mutiraoDias||0)+1;T.mutiraoParaDono=(T.mutiraoParaDono||0)+dono;(o.mutirao??={})[a.id]=(o.mutirao[a.id]||0)+1;Social.tie?.(a,o,.03);got-=dono}
        }
      }
      const k=t.r;a.detail='Colheu '+got.toFixed(1).replace('.',',')+' de '+E.GOODS[k].name+(t.cells.length>1?' em '+t.cells.length+' lotes':'')+'.';
      s.emit('grain',a.id,'',got);a.lastObj=t.site;Social.claim(s,a,t.site,.4);
      return got;
    }
    if(t.kind==='fertilize'){
      let tot=0;
      for(const c of t.cells||[t.site]){
        if(!c.crop||c.crop.fertil)continue;
        const x=E.use(a,'ad',1);if(x<=0)break;m.input.ad+=x;tot+=x;
        c.N=min(1.8,c.N+.35*x);c.org=min(1.2,c.org+.12*x);c.crop.fertil=true;s.agro.fertilized++;
      }
      if(!tot)return 0;
      if(a.adN===0)s.emit('plant',a.id,a.name+' adubou a roça pela primeira vez.',1);
      a.detail='Adubou '+(t.cells?.length>1?t.cells.length+' lotes da roça':'a roça')+'.';return tot;
    }
    if(t.kind==='compost'){
      const x=t.r?E.use(a,t.r,t.n||1):min(t.n||1,max(0,E.hand(a)-E.load(a.stock)));if(t.r)m.input[t.r]+=x;
      if(x<=0)return 0;
      E.produce(s,a,'ad',x*.8);s.agro.composted++;
      if(!t.r){a.detail='Juntou serrapilheira da mata para fazer composto.';return x}
      a.detail='Fez composto com '+E.GOODS[t.r].name+'.';return x;
    }
    return 0;
  }
  // ---------- Ciclo ----------
  // Aliado de quem planta: a colheita alheia só vira mutirão com laço > .35, parentesco ou mesmo grupo (retorna a força do laço, ou 0).
  function helper(s,a,id){
    if(s.cfg.mutirao===0||id==null||id===a.id)return 0;
    const o=s.all[id];if(!o||o.dead)return 0;
    const t=a.ties?.get(id)||0;
    return t>.35||Life.kin(a,o)||(a.group>=0&&a.group===o.group&&t>.15)?max(.2,min(1,t)):0;
  }
  function minute(s,m){
    const W=s.world;
    for(const c of W.cells){
      if(!c.arable||c.N==null)continue;
      const cr=c.crop;
      if(!cr){c.N=min(.55+.35*min(1.5,c.base),c.N+.012);c.pest*=.85;c.org=min(.8,c.org+.004);continue}
      const k=cr.kind||'g';
      // Janela rígida da safra (SPEC §23.1, #94): lavoura madura que ninguém colhe apodrece no pé. Passados 3 min de madura, perde cfg.ripeDecay (.06)
      // do rendimento por minuto (some de vez aos 9 min, em economy.js). O que se perde é a oportunidade de quem estava ocupado em outra coisa:
      // s.tot.safraAtrasoPerda soma a comida que deixou de ser colhida por atraso. cfg.ripeDecay=0 volta ao corte seco.
      if(cr.growth>=1&&(cr.ripe||0)>3*120&&(s.cfg.ripeDecay??.06)>0){
        const d=cr.yield*(s.cfg.ripeDecay??.06);cr.yield-=d;const T=s.tot??={};T.safraAtrasoPerda=(T.safraAtrasoPerda||0)+d;
      }
      cr.fit+=fit(s,k,c);cr.fitN++;
      // O feijão põe nitrogênio no lote e nos vizinhos.
      if(k==='y'){c.N=min(1.8,c.N+.02);for(const n of neighbors(s,c))if(n.N!=null)n.N=min(1.8,n.N+.006)}
      // Praga: cresce com a carga do lote e com lotes iguais em volta; lotes diferentes a freiam.
      const nb=neighbors(s,c),same=nb.filter(x=>x.crop&&x.crop.kind===k).length,diff=nb.filter(x=>x.crop&&x.crop.kind!==k).length;
      const press=c.pest+.12*same-.1*diff;
      if(press>.5&&s.rng()<.02*press*press*(s.cfg.ecology??1)){
        cr.growth-=.4;s.agro.blights++;m.blights=(m.blights||0)+1;
        for(const x of nb)if(x.crop&&x.crop.kind===k)x.pest=min(1.5,x.pest+.15);
        if(cr.growth<0){const who=s.all[cr.planter];c.crop=null;s.emit('destroy',null,'Uma praga destruiu a plantação de '+CROPS[k].name+(who?' de '+who.name:'')+'.',0,c.x,c.y)}
      }
    }
    // Esterco: animais no cercado adubam a casa de quem cuida deles.
    for(const n of W.animals){
      if(n.dead||n.wild||!n.pen)continue;
      const who=s.all[n.tamer];if(!who||who.dead)continue;
      const x=Nature.SPECIES[n.species]?.draft?.25:.1;CavernaUso.animalProduct(s,who,n.pen,'ad',x);
    }
    // Domesticar plantas: quem colhe muito de uma planta silvestre aprende a plantá-la.
    for(const a of s.agents){
      prep(s,a);if(!a.adult)continue;
      for(const k of KEYS){
        const C=CROPS[k];if(!C.wild||a.crops.has(k))continue;
        let use=0;for(const d of W.deposits)if(d.res===C.wild)use+=a.usage.get(d.uid)||0;
        if(use>2&&s.rng()<.02*(s.cfg.innovation??1)*(a.curiosity||.6)){a.crops.add(k);s.agro.learned++;s.emit('plant',a.id,a.name+' aprendeu a plantar '+CROPS[k].name+'.',1)}
      }
    }
    m.fields=W.cells.filter(c=>c.crop).length;
    const sown=s.agro.mono+s.agro.mixed;m.mixShare=sown?s.agro.mixed/sown:0;
    m.cropKinds={};for(const c of W.cells)if(c.crop){const k=c.crop.kind||'g';m.cropKinds[k]=(m.cropKinds[k]||0)+1}
    m.soilN=W.cells.filter(c=>c.arable).reduce((v,c)=>v+(c.N||0),0)/max(1,W.cells.filter(c=>c.arable).length);
  }
  return {init,options,values,label,finish,minute,every10,KINDS,CROPS,neighbors,fit};
})();
