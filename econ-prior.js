/* Economia de subsistência. A aleatoriedade vem somente da semente do cenário.
   Um passo é um período econômico, não um quadro da animação. */
const Economy = (() => {
  'use strict';
  const {min,max,sqrt,log1p,abs,exp} = Math;
  const EPS=1e-8;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function gini(values) {
    values.sort((a,b)=>a-b);
    let total=0, weighted=0;
    for (let i=0;i<values.length;i++){
      total+=values[i];
      weighted+=(2*i+1-values.length)*values[i];
    }
    return total>EPS? clamp(weighted/(values.length*total)) : 0;
  }
  const names=("Lia Beto Íris Joel Dara Tom Nina Caio Luna Juca Raí Cora Dalva Davi Mel Bento Léo Mai Rui Ana Dora Teo Luísa Érico Noé Luma Nara Gael Vini Ju Ema Hugo Ivo Liz Mila Yuri Lua Zeca Jô Ravi Bia Tito Zoe Bob Vivi Rita Ian Sofia Uli Tainá Ágata Cris Raul Nilo Lila Luan Jade Yara Iara Jéssica Ulisses Joana Olívia César Iris Sara Yumi Moa Eno Tiê Lia Nino Pedro Luna Elisa Alan Duda Ney Raquel Heitor Carlota Omar Isis Cleo Lara Felipe Eva Alice Aila Bruno Mia Mara Maia Max Theo Abel Paulo Lucas Dandara Dália Lucas").split(' ').filter((x,i,l)=>l.indexOf(x)===i);
  const goods=['f','w','k'], words={f:'frutas',w:'madeira',k:'ferramentas'};
  const bag=()=>({f:0,w:0,k:0});
  const quantity=b=>b.f+b.w+b.k;
  const fmt=x=>x.toFixed(1).replace('.',',');
  const shuffle=(list,rng)=>{
    for(let i=list.length-1;i>0;--i){
      const j=Math.floor(rng()*(i+1));
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  };
  function stats(tick){
    return {tick, fruit:0, wood:0, tools:0, gini:0, energy:0, pacts:0, cooperation:0,
      flows:{own:0,gift:0,common:0,raid:0}, produced:bag(), consumed:0, spoiled:0, surplus:0,
      balance:0, labor:0, need:0, inputW:0, wearK:0, error:0, collectors:0, deposits:0,
      due:0, honored:0, raids:0, guarding:0, direct:0, gross:0};
  }
  // As árvores pertencem ao meio físico. O balanço contabiliza somente bens extraídos.
  function measure(s,m){
    const wealth=[];
    for(const a of s.agents) {
      m.energy+=a.energy/s.agents.length;
      wealth.push(quantity(a.stock)+quantity(a.cave.stock));
      m.gross+=a.capacity;
    }
    m.surplus=m.gross*(1-(s.cfg.rho??.62));
    for(const obj of [...s.agents,...s.world.caves,...s.world.funds]){
      m.fruit+=obj.stock.f;
      m.wood+=obj.stock.w;
      m.tools+=obj.stock.k;
    }
    m.gini=gini(wealth);
    m.pacts=s.pacts.length;
    m.rules=s.rules.length;
    m.emergent=s.rules.filter(r=>r.emergent).length;
    m.games=s.games.n;
    m.mixed=s.games.mixed;
    m.cooperation=s.cooperation||0;
    m.due=s.games?.due||0;
    m.honored=s.games?.honored||0;
    m.balance=m.produced.f-m.consumed-m.spoiled;
    m.direct=m.flows.gift;
    if(s.tick>0){
      const last=s.stats;
      m.error=max(abs(m.fruit-last.fruit-m.balance),abs(m.wood-last.wood-m.produced.w+m.inputW),
        abs(m.tools-last.tools-m.produced.k+m.wearK));
      s.history.push(m);
    }
    s.stats=m;
  }
  function create(cfg,world,rng){
    const s={cfg,world,rng,tick:0,agents:[],events:[],effects:[],history:[],pacts:[],rules:[],stats:stats(0)};
    s.emit=(type,agent,text,amount=0,x,y)=>{
      const a=s.agents[agent];
      if(text)s.events.push({tick:s.tick,type,text,agent});
      if(a||x!=null) s.effects.push({type,agent,amount,x:x??a?.x,y:y??a?.y});
    };
    const order=shuffle(names.slice(),rng);
    for(let id=0;id<cfg.population;id++){
      const cave=world.caves[id];
      const fund=world.funds.reduce((u,v)=>!u||dist(v,cave)<dist(u,cave)?v:u,null);
      const energy=66+31*rng();
      const a={
        id,type:'agent',name:order[id%order.length]+(id>=order.length?' '+(1+Math.floor(id/order.length)):''),
        x:cave.x+Math.round(18*rng()-9),y:cave.y+6+Math.round(7*rng()),
        cave,fund:fund?.id??0,stock:bag(),production:bag(),promised:bag(),origin:bag(),
        action:'Explorando a clareira',detail:'Procurando recursos nas redondezas.',
        energy,strength:.5+energy/115,capacity:.42+.012*energy,labor:0,ate:0,demand:0,toolUse:0,q:1,
        solidarity:.2+1.6*rng(),skill:{f:.72+.6*rng(),w:.72+.6*rng(),k:.72+.6*rng()},
        effort:.8+.4*rng(),appetite:.8+.4*rng(),guard:0,threat:0,target:null
      };
      cave.stock.f=1.3+1.4*rng();
      cave.defense=0;
      s.agents.push(a);
    }
    for(const obj of world.funds)obj.defense=0;
    for(const t of world.trees){
      t.next=2+Math.floor(6*rng());
      t.season=rng()*Math.PI*2;
    }
    Social.init(s);
    measure(s,s.stats);
    return s;
  }
  function renew(s,m){
    const {growth,spoilage}=s.cfg;
    for(const t of s.world.trees){
      // Ritmos defasados, safras e reposição de árvores derrubadas.
      if(t.type==='fruit'){
        if(--t.next<=0){
          const season=1+.35*Math.cos(s.tick*Math.PI/18+t.season);
          t.stock=min(t.max,t.stock+t.max*.4*season);
          t.next=max(1,Math.round((4+3*s.rng())/growth));
        }
      }else if(t.regrow>0){
        if(--t.regrow<=0) t.stock=t.max;
      }else if(t.stock<t.max){
        t.stock=min(t.max,t.stock+.055*growth);
      }
    }
    for(const obj of [...s.agents,...s.world.caves,...s.world.funds]){
      const loss=obj.stock.f*spoilage;
      obj.stock.f-=loss;
      m.spoiled+=loss;
    }
    for(const a of s.agents) a.production.f*=1-spoilage;
  }
  const draw=(b,r,v)=>{
    const take=clamp(v,0,b[r]);
    b[r]-=take;
    return take;
  };
  const stock=(a,r)=>a.stock[r]+a.cave.stock[r];
  function use(a,r,v) {
    // Primeiro o estoque imediato, depois a retirada explícita do esconderijo.
    const direct=draw(a.stock,r,v);
    return direct+draw(a.cave.stock,r,v-direct);
  }
  function setup(s,m,a){
    a.next=bag();
    a.labor=a.toolUse=a.guard=a.ate=a.demand=0;
    a.q=1;
    a.due=[];
    a.guardAt=null;
    a.target=null;
    // As parcelas firmadas no pacto incidem no mesmo produto bruto. Todas são
    // reservadas antes do uso próprio. Recebimentos jamais geram nova obrigação.
    const schedule=(kind,source,r,qty,to)=>{
      if(qty<=EPS)return;
      const n=draw(source,r,qty);
      if(n>0)a.due.push({kind,r,n,to});
    };
    for(const r of goods){
      for(const d of a.social.deposit[r])schedule('deposit',a.stock,r,a.production[r]*d.frac,d.to);
      for(const d of a.social.give[r])schedule('give',a.stock,r,a.production[r]*d.frac,d.to);
      const base=a.cave.stock[r];
      for(const d of a.social.aid[r])schedule('aid',a.cave.stock,r,base*d.frac,d.to);
      const shared=a.due.reduce((n,d)=>n+(d.r===r&&d.kind!=='aid'?d.n:0),0);
      const kept=min(a.stock[r],max(0,a.production[r]-shared));
      if(a.production[r]>EPS) a.promised[r]=.64*a.promised[r]+.36*shared/a.production[r];
      a.origin[r]=a.stock[r]>EPS?kept/a.stock[r]:0;
      m.flows.own+=kept;
    }
    a.production=bag();
    const assign=(target,h)=>{
      if(!target)return;
      h=clamp(h,0,a.capacity-a.guard);
      if(h<=EPS)return;
      a.guard+=h;
      target.defense+=h*a.strength;
      if(!a.guardAt||a.guardAt.h<h) a.guardAt={target,h};
    };
    for(const d of a.social.guard)assign((d.cave?s.world.caves:s.world.funds)[d.to],a.capacity*d.frac);
    // Defesa autônoma reage ao risco vivido, sem direito de propriedade presumido.
    if(a.threat>.025&&quantity(a.cave.stock)>.25)
      assign(a.cave,min(a.capacity*.48,.42*a.threat));
    a.threat*=.65;
    m.guarding+=a.guard;
  }
  function effortCost(a,t,force=0,q=1){
    return a.appetite*(.23+.23*t+.31*t*t+.68*force/sqrt(q));
  }
  function harvest(s,a,r,t,k,q,total){
    const c=s.cfg;
    const technique=(r==='f'?2.98*c.prodF:2.55*c.prodW)*a.skill[r];
    const synergy=1+.78*c.collective*(1-1/q);
    const crowd=1+.012*c.crowding*total;
    // T + αK é o insumo equivalente: isoquantas lineares com produto côncavo.
    return technique*log1p((t+1.04*k)*synergy)/crowd;
  }
  function makeTools(s,a,t,w){
    return .94*s.cfg.prodK*a.skill.k*log1p(.75*t+.88*w)*min(1,w/.5,t/.34);
  }
  function price(s,a,r) {
    const holding=stock(a,r);
    const hunger=1-a.energy/100;
    // A privação extrema também encarece a perda da capacidade futura de trabalhar.
    if(r==='f') return (.16+2.3*exp(-holding/2.8)+2*hunger)*s.cfg.utility+11*hunger**6;
    if(r==='k') return .09+2.65*exp(-holding/1.7);
    return .035+1.35*exp(-holding/2.05-stock(a,'k')/3.2);
  }
  function plan(s,a,groups){
    const c=s.cfg, rng=s.rng, left=max(0,a.capacity-a.guard);
    const rest={kind:'rest',site:a.guardAt?.target||a.cave,t:0,k:0,w:0,value:.035};
    if(left<.08)return rest;
    let best=rest;
    const V={f:price(s,a,'f'),w:price(s,a,'w'),k:price(s,a,'k')};
    const costF=.44+.68*c.utility*(1-a.energy/100);
    const work=(t,force=0,q=1)=>costF*(effortCost(a,a.guard+t,force,q)-effortCost(a,a.guard))
      +a.effort*c.disutility*(.28*t+.15*t*t);
    const gain=(r,n)=>V[r]*2.8*log1p(n/2.8);
    // A experiência informa a parcela que será partilhada. Quem compartilha
    // voluntariamente também atribui utilidade à produção destinada a terceiros.
    const outputValue=(r,n)=>gain(r,n)*(1-a.promised[r]*
      (1-clamp(.30+.21*a.solidarity*c.altruism+.1*a.trust)));
    function consider(kind,site,r,t,k,w,value){
      if(value>best.value)best={kind,site,r,t,k,w,value};
    }
    // Planos discretos de esforço e ferramentas, com estimativa de congestionamento
    // do último período. A produção real usará o trabalho contemporâneo de todos.
    const times=[.36*left,.68*left,left];
    const tools=[0], available=min(1.55,stock(a,'k'));
    if(available>.45) tools.push(.41);
    if(available>.04) tools.push(available);
    const locations={f:null,w:null}, metric={f:Infinity,w:Infinity};
    for(const site of s.world.trees){
      if(site.stock<.08||site.regrow>0)continue;
      const r=site.type==='fruit'?'f':'w';
      const n=groups.get(site)?.length||0;
      const dx=a.x-site.x,dy=a.y-site.y;
      const distance=sqrt(dx*dx+dy*dy);
      const rank=distance+.09*dist(a.cave,site)+41*max(0,1.9-site.stock/(n+1))
        -min(120,c.collective*42)*(n>0&&site.stock>=2.5*(n+1)?1:0);
      if(rank<metric[r]){locations[r]=site;metric[r]=rank;}
    }
    const travel=site=>.0031*dist(a,site)+.00055*dist(a.cave,site);
    for(const r of ['f','w']){
      const site=locations[r];
      if(!site)continue;
      const q=1+(groups.get(site)?.length||0), path=travel(site), interest=.91+.18*rng();
      for(const t of times)for(const k of tools){
        const output=min(site.stock/q,harvest(s,a,r,t,k,q,s.natureLabor??(.5*s.agents.length)));
        const value=interest*outputValue(r,output)-work(t)-.24*k*V.k-path;
        consider('nature',site,r,t,k,0,value);
      }
    }
    if(stock(a,'w')>.06){
      const wood=min(2.3,stock(a,'w'));
      for(const t of times)for(const w of [min(.58,wood),wood]){
        const output=makeTools(s,a,t,w);
        const value=outputValue('k',output)-work(t)-w*.34*V.w-.43*travel(a.cave);
        consider('craft',a.cave,'k',t,0,w,value);
      }
    }
    // Escolha de fundo específico ou de qualquer fundo aberto. O limite residual
    // está em unidades, calculado por Social.allow conforme a regra local.
    const unauthorized=[];
    for(const site of s.world.funds){
      for(const r of goods){
        if(site.stock[r]<.045)continue;
        const possible=Social.allow(s,a,site,r);
        const n=min(site.stock[r],possible,r==='f'?2.45:1.7);
        const t=min(left,.13+.04*n);
        if(n>.035)consider('fund',site,r,t,0,0,gain(r,n)-work(t)-travel(site)*.63);
        if(site.stock[r]-possible>.12)unauthorized.push([site,r]);
      }
    }
    // Restrição de busca: oportunidades próximas ou incursões em caso de escassez.
    // O custo por unidade depende da força, da proteção e da distância. Os locais
    // mais fáceis de cada recurso entram primeiro na comparação de rendimentos.
    const difficulty={f:Infinity,w:Infinity,k:Infinity},targets={};
    const inspect=(site,r,distance)=>{
      const n=site.stock[r];
      if(n<.12)return;
      const resistance=site.type==='agent'?site.strength:site.defense;
      const q=1+(groups.get(site)?.filter(g=>g.p.kind==='raid'&&g.p.r===r).length||0);
      const d=(.23+resistance+.004*distance)/(min(2.25,n/q)*sqrt(q));
      if(d<difficulty[r]){difficulty[r]=d;targets[r]={site,q,resistance,distance};}
    };
    for(const [site,r] of unauthorized)inspect(site,r,dist(a,site));
    const radius=172+218*(1-a.energy/100);
    for(const other of s.agents){
      if(other===a)continue;
      for(const site of [other,other.cave]){
        const distance=dist(a,site);
        if(distance>radius)continue;
        for(const r of goods)inspect(site,r,distance);
      }
    }
    const penalty=.31*c.pressure*(.2+a.trust)+.32*c.altruism*a.solidarity;
    for(const r of goods){
      if(!targets[r])continue;
      const {site,q,resistance,distance}=targets[r];
      for(const t of times)for(const k of tools){
        const weight=power(a,t,k);
        const chance=success(q*weight,resistance);
        const output=min(site.stock[r]/q,3.15*weight);
        if(site.type==='fire'&&output<=Social.allow(s,a,site,r)+EPS)continue;
        const regret=site.type==='fire'?penalty*(1.5-a.social.betray):penalty;
        const value=chance*gain(r,output)-work(t,t,q)-.33*k*V.k-.0027*distance-regret;
        consider('raid',site,r,t,k,0,value);
      }
    }
    return best;
  }
  const power=(a,t,k)=>a.strength*log1p(2*t+1.45*k);
  const success=(power,resistance)=>power/(power+.66*resistance+.09);
  function reserveInputs(m,a,p){
    a.labor=a.guard+p.t;
    m.labor+=a.labor;
    // Ferramentas saem do estoque mesmo se não se desgastarem por completo.
    // O saldo após o uso volta ao esconderijo.
    a.toolUse=p.k=use(a,'k',p.k);
    const wear=p.k*(p.kind==='raid'?.33:.24);
    a.cave.stock.k+=p.k-wear;
    m.wearK+=wear;
    p.w=use(a,'w',p.w);
    m.inputW+=p.w;
  }
  function produce(a,m,r,n){
    m.produced[r]+=n;
    a.next[r]+=n;
    a.production[r]+=n;
  }
  function execute(s,m,site,list){
    const majority=list.filter(({p})=>p.kind==='nature');
    if(majority.length){
      const q=majority.length;
      const r=majority[0].p.r;
      let pool=0;
      for(const {a,p} of majority)pool+=p.output=harvest(s,a,r,p.t,p.k,q,s.natureLabor);
      const total=draw(site,'stock',pool);
      for(const {a,p} of majority){
        a.q=q;
        produce(a,m,r,p.got=pool>0?total*p.output/pool:0);
      }
      if(q>1){
        m.collectors+=q;
        if(q>2||s.rng()<.32)s.events.push({tick:s.tick,type:site.type,text:q+' agentes coletaram '+fmt(total)+' de '+words[r]+' em grupo.',agent:majority[0].a.id});
      }
      if(site.type==='wood'&&site.stock<EPS){
        site.regrow=max(1,Math.ceil((20+18*s.rng())/s.cfg.growth));
        s.emit('cut',majority[0].a.id,majority[0].a.name+' derrubou uma árvore.',total,site.x,site.y);
      }
    }
    for(const {a,p} of list){
      if(p.kind==='craft') produce(a,m,'k',p.got=makeTools(s,a,p.t,p.w));
      if(p.kind==='fund'){
        const cap=Social.allow(s,a,site,p.r);
        p.got=draw(site.stock,p.r,min(cap,p.r==='f'?2.45:1.7));
        a.next[p.r]+=p.got;
        m.flows.common+=p.got;
        if(p.got>0)Social.take(s,a,site,p.r,p.got);
      }
    }
    for(const r of goods){
      const group=list.filter(({p})=>p.kind==='raid'&&p.r===r);
      if(!group.length) continue;
      m.raids+=group.length;
      const sum=group.reduce((n,{a,p})=>n+power(a,p.t,p.k),0);
      const resistance=site.type==='agent'?site.strength:site.defense;
      const chance=success(sum,resistance);
      const loot=s.rng()<chance?draw(site.stock,r,sum*3.15):0;
      for(const {a,p} of group){
        a.q=group.length;
        p.got=sum>0?loot*power(a,p.t,p.k)/sum:0;
        a.next[r]+=p.got;
        if(site.type==='fire'&&p.got>0)Social.take(s,a,site,r,p.got);
      }
      if(site.type==='cave')s.agents[site.id].threat+=1;
      if(site.type==='agent')m.flows.own=max(0,m.flows.own-loot*site.origin[r]);
      m.flows.raid+=loot;
      const actor=group[0].a;
      const source=site.type==='agent'?'com '+site.name:site.type==='cave'?'no abrigo de '+s.agents[site.id].name:'no fundo '+(site.id+1);
      const title=group.length>1?'O grupo de '+actor.name:actor.name;
      s.events.push({tick:s.tick,type:'raid',text:title+(loot>0?' tomou '+fmt(loot)+' de '+words[r]:' falhou na disputa')+' '+source+'.',agent:actor.id});
    }
  }
  function deliver(s,m,a){
    // Entregas e depósitos chegam após a disputa pelos saldos de abertura.
    // Assim não há encadeamento fictício de retiradas em um mesmo período.
    let largest;
    for(const d of a.due){
      const {kind,r,n,to}=d;
      if(!largest||n>largest.n)largest=d;
      if(kind==='deposit'){
        const fund=s.world.funds[to];
        fund.stock[r]+=n;
        m.deposits+=n;
        Social.put(s,a,fund,r,n);
      }else{
        s.agents[to].next[r]+=n;
        m.flows.gift+=n;
      }
    }
    if(largest&&largest.n>.035){
      const {kind,r,n,to}=largest;
      const isDeposit=kind==='deposit';
      const dest=isDeposit?s.world.funds[to]:s.agents[to];
      const text=n>.6||s.rng()<.13?a.name+(isDeposit?' depositou ':' entregou ')+fmt(n)+' de '+words[r]+
        (isDeposit?' no fundo '+(to+1):' para '+dest.name)+'.':'';
      s.emit(isDeposit?'store':'give',a.id,text,n,dest.x,dest.y);
    }
  }
  function eat(a,m,p){
    const need=effortCost(a,a.labor,p.kind==='raid'?p.t:0,a.q);
    a.demand=need;
    a.ate=use(a,'f',need+(100-a.energy)/71);
    m.consumed+=a.ate;
    m.need+=need;
    a.energy=clamp(a.energy+34*(a.ate-need),0,100);
    a.strength=.36+.0065*a.energy+.43*log1p(a.ate)+.17*log1p(a.toolUse);
    // Todo o controle imediato anterior foi encerrado ao fim deste período.
    for(const r of goods)a.cave.stock[r]+=a.stock[r];
    a.stock=a.next;
    a.next=null;
  }
  function locate(s,a,site,index){
    const angle=(a.id*2.4+s.tick*.4)%6.28;
    for(let j=0;j<8;j++){
      const phase=angle+j*.7854+index*2.4;
      const range=12+min(14,index*2);
      const x=Math.round(clamp(site.x+Math.cos(phase)*range,9,s.world.w-9));
      const y=Math.round(clamp(site.y+8+Math.sin(phase)*range*.66,17,s.world.h-6));
      if(!s.world.bank||s.world.bank(x,y)>4)return {x,y};
    }
    return {x:site.x,y:site.y};
  }
  function trace(s,a,p){
    const {site,kind,r,got}=p;
    const group=a.q>1?' em grupo':'';
    const out=fmt(got||0)+' de '+words[r];
    let type,desc;
    a.target={id:site.id,type:site.type};
    if(kind==='nature'){
      a.action=(r==='f'?'Colhendo frutas':'Cortando madeira')+group;
      desc='Coletou '+out+(a.q>1?' com '+(a.q-1)+' parceiro'+(a.q>2?'s':''):'')+'.';
      type=site.type;
    }else if(kind==='craft'){
      a.action='Fabricando ferramentas';
      desc='Transformou '+fmt(p.w)+' de madeira em '+out+'.';
      type='tool';
    }else if(kind==='raid'){
      a.action='Disputando '+words[r]+group;
      desc=(got>0?'Tomou '+out:'Não obteve recursos')+
        (site.type==='fire'?' no fundo '+(site.id+1):site.type==='agent'?' de '+site.name:' na caverna de '+s.agents[site.id].name)+'.';
      type='raid';
    }else if(kind==='fund'){
      a.action='Retirando '+words[r];
      desc=got>0?'Retirou '+out+' do fundo '+(site.id+1)+'.':'O estoque do fundo se esgotou.';
      type='take';
    }else if(a.guard>EPS){
      a.action=site.type==='fire'?'Protegendo o fundo '+(site.id+1):site===a.cave?'Protegendo a caverna':'Protegendo '+s.agents[site.id].name;
      type='guard';
      desc='Dedicou '+fmt(a.guard)+' h à proteção.';
    }else {
      a.action=a.ate>0?'Repondo as energias':'Descansando';
      desc=a.ate>0?'Consumiu '+fmt(a.ate)+' de frutas.':'Sem frutas disponíveis para consumo.';
      type='eat';
    }
    if(a.guard>EPS&&kind!=='rest')desc+=' Guardou por '+fmt(a.guard)+' h.';
    a.detail=desc;
    if(type!=='eat'||a.ate>0)s.emit(type,a.id,'',got??(type==='guard'?a.guard:a.ate));
  }
  function step(s){
    s.tick++;
    s.effects=[];
    const m=stats(s.tick);
    renew(s,m);
    Social.begin(s);
    for(const f of s.world.funds)f.defense=0;
    for(const a of s.agents)a.cave.defense=.55*a.strength;
    for(const a of s.agents)setup(s,m,a);
    const groups=new Map();
    let total=0;
    // Prioridade aleatória reproduzível para desempates e reservas de local.
    // Precisamos de todas as intenções antes de calcular as externalidades.
    for(const a of shuffle(s.agents.slice(),s.rng)){
      const p=plan(s,a,groups);
      if(!groups.has(p.site))groups.set(p.site,[]);
      groups.get(p.site).push({a,p});
      if(p.kind==='nature')total+=p.t;
    }
    s.natureLabor=total;
    for(const list of groups.values()){
      list.forEach(({a,p},i)=>{
        reserveInputs(m,a,p);
        p.position=locate(s,a,p.site,i);
      });
    }
    for(const [site,list] of groups)execute(s,m,site,list);
    for(const a of s.agents)deliver(s,m,a);
    for(const list of groups.values())for(const {a,p} of list){
      eat(a,m,p);
      Object.assign(a,p.position);
      trace(s,a,p);
    }
    // Amostra de ações comuns intercalada com as notícias de pactos e disputas.
    // O rodízio não consome números pseudoaleatórios do modelo econômico.
    const samples={};
    for(const list of groups.values()) for(const {a,p} of list){
      if(p.got<.05||!['nature','craft','fund'].includes(p.kind))continue;
      const type=p.kind==='craft'?'tool':p.kind==='fund'?'take':p.site.type;
      if(samples[type])continue;
      const text=a.name+(
        type==='take'?' retirou '+fmt(p.got)+' de '+words[p.r]+' do fundo '+(p.site.id+1):
        type==='tool'?' produziu '+fmt(p.got)+' de ferramentas':
        (type==='fruit'?' colheu ':' coletou ')+fmt(p.got)+' de '+words[p.r]+(a.q>1?' em grupo':'')
      )+'.';
      samples[type]={tick:s.tick,type,agent:a.id,text};
    }
    const events=Object.values(samples);
    for(let i=0;i<min(2,events.length);i++)s.events.push(events[(i+s.tick)%events.length]);
    s.idle=quantity(m.produced)>EPS?0:(s.idle||0)+1;
    if(s.idle===5||s.idle>5&&s.idle%25===0) {
      const reason=m.guarding>.98*m.labor&&m.labor>0?' Quase todo o trabalho foi para a guarda.':
        m.labor<EPS?' Todos escolheram descansar.':'';
      s.events.push({tick:s.tick,type:'eat',agent:null,text:'Sem produção há '+s.idle+' períodos.'+reason});
    }
    Social.end(s);
    measure(s,m);
    for(const a of s.agents)a.capacity=.42+.012*a.energy;
    if(s.events.length>150)s.events.splice(0,s.events.length-150);
    return s;
  }
  return {create,step};
})();
