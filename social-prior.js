/* Instituições locais. Todas as frações no motor são números entre 0 e 1. */
const Social = (() => {
  'use strict';
  const clamp = (v, lo=0, hi=1) => Math.max(lo, Math.min(hi, v));
  // Jogos simultâneos. Em cada célula está o par de utilidades [linha, coluna].
  // Ordem da matriz plana m = [CC, CD, DC, DD]. C representa o compromisso.
  function solve(m, rng=Math.random) {
    const pure = [];
    let best = -1, risk = -Infinity, value = -Infinity;
    for (let i=0; i<4; i++) {
      const du=m[i][0]-m[i^2][0], dv=m[i][1]-m[i^1][1];
      if (du>=0 && dv>=0) {
        pure.push(i);
        // Dominância de risco. Em caso de empate, maior utilidade agregada.
        const loss=du*dv, sum=m[i][0]+m[i][1];
        if (loss>risk || (loss===risk && sum>value)) {
          best=i; risk=loss; value=sum;
        }
      }
    }
    let p, q;
    if (best>=0) {
      p=+(best<2); q=+(best%2===0);
    } else {
      // Nenhum equilíbrio em estratégias puras. Cada mistura torna a outra parte indiferente.
      const [[a,e],[b,f],[c,g],[d,h]]=m;
      p=clamp((h-g)/((e-f)+(h-g)));
      q=clamp((d-b)/((a-c)+(d-b)));
      best=2*+(rng()>=p) + +(rng()>=q);
    }
    const weights=[p*q,p*(1-q),(1-p)*q,(1-p)*(1-q)];
    const utility=[0,1].map(j=>weights.reduce((s,w,i)=>s+w*m[i][j],0));
    return {matrix:m, pure, mixed:!pure.length, p,q, choice:best, a:best<2, b:best%2===0, utility};
  }

  const goods=['f','w','k'], basket=()=>({f:0,w:0,k:0}), lists=()=>({f:[],w:[],k:[]});
  const instructions=()=>({give:lists(),deposit:lists(),aid:lists(),guard:[],betray:0});
  const pct=x=>Math.round(x*100)+'%';
  const local=f=>f<0?'fundo local':'fundo '+(f+1);
  const names={f:'frutas',w:'madeira',k:'ferramentas',all:'cada bem'};
  const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const emptyStats=()=>({n:0,mixed:0,honored:0,due:0});
  function play(s,m) {
    const ans=solve(m,s.rng);
    s.games.n++;
    if(ans.mixed) s.games.mixed++;
    return ans;
  }
  function clause(action,frac,when='always',resource='all',fund=-1){
    return {action,frac:clamp(frac),when,resource,fund};
  }
  function title(t) {
    const p=pct(t.frac), what=names[t.resource], where=local(t.fund);
    const lines={
      deposit:'Destinar '+p+' da produção de '+what+' ao '+where,
      give:'Dar '+p+' da produção de '+what+' ao vizinho',
      aid:'Ceder '+p+' de '+what+' da caverna ao vizinho',
      guard:'Vigiar o '+where+' com '+p+' do trabalho',
      watch:'Vigiar a caverna vizinha com '+p+' do trabalho'
    };
    return lines[t.action]+({always:'',safe:' com ao menos 3 frutas na caverna',need:' se faltar fruta ao vizinho',low:' se o '+where+' tiver menos de 3 frutas'})[t.when];
  }
  function register(s,t,emergent=false){
    const rule={...t,label:t.label||title(t),emergent,since:s.tick,support:0,due:0,mass:0};
    s.rules.push(rule);
    return rule;
  }
  function init(s){
    const c=s.cfg;
    s.games=emptyStats(); s.pacts=[]; s.rules=[]; s.cooperation=0;
    s.conventions={};
    const base=[clause('deposit',c.contribution),clause('aid',c.reciprocity,'need'),clause('guard',c.protection)];
    for(const t of base.concat(c.terms||[])){
      if(t.frac>0) register(s,clause(t.action,t.frac,t.when,t.resource,t.fund));
    }
    for(const f of s.world.funds){
      const {cap=1,min=0}=c.fundRules?.[f.id]||{};
      const label='Fundo '+(f.id+1)+' · saque até '+pct(cap)+' · contribuição mínima '+pct(min);
      f.quota={cap,min}; f.openStock={...f.stock};
      if (cap<1 || min>0) f.accessRule=register(s,{action:'access',fund:f.id,label});
    }
    for(const a of s.agents) {
      a.trust=0.35+0.43*s.rng(); a.social=instructions();
      a.ledger=s.world.funds.map(()=>({paid:basket(),sum:basket(),drawn:basket()}));
      a.generated=basket();
      a.neighbors=s.agents.filter(b=>a!==b)
        .sort((b,c)=>near(a.cave,b.cave)-near(a.cave,c.cave)).map(b=>b.id);
    }
  }

  // O acesso no início de t depende apenas do histórico fechado até t-1.
  function ratio(a,f,r){
    const x=a.ledger[f.id].sum[r];
    return x<1e-8 ? 0 : clamp(x/Math.max(1e-8,a.generated[r]));
  }
  function allow(s,a,f,r){
    if(ratio(a,f,r)+1e-8 < f.quota.min) return 0;
    if(f.quota.cap>=1) return f.stock[r];
    const room=f.openStock[r]*f.quota.cap-a.ledger[f.id].drawn[r];
    return clamp(room,0,f.stock[r]);
  }
  function put(s,a,f,r,qty){ a.ledger[f.id].paid[r]+=qty }
  function take(s,a,f,r,qty){
    // O débito pode ser efetuado antes da notificação. Testar a cota, nunca o saldo final.
    const ledger=a.ledger[f.id];
    ledger.drawn[r]+=qty;
    if(f.accessRule && qty>1e-8){
      const allowed=ratio(a,f,r)+1e-8>=f.quota.min && (f.quota.cap>=1 || ledger.drawn[r]<=f.openStock[r]*f.quota.cap+1e-8);
      tally(s,a,allowed,f.accessRule);
    }
  }
  function tally(s,a,ok,rule){
    s.games.due++; a.obligations++;
    if(ok){s.games.honored++; a.fulfilled++}
    if(rule){
      rule.due++;
      rule.support=(rule.mass*rule.support+(+ok))/(rule.mass+1);
      rule.mass=Math.min(40,rule.mass+1);
    }
  }
  function trigger(s,a,t,partner){
    const fund=s.world.funds[t.fund<0?a.fund:t.fund];
    if(t.when==='safe' && a.cave.stock.f<3) return null;
    if(t.when==='low' && (!fund || fund.stock.f>=3)) return null;
    const needs=t.when==='need', isFund=t.action==='guard'||t.action==='deposit';
    if(!partner && (needs||!isFund)) {
      const id=needs?a.neighbors.find(i=>s.agents[i].cave.stock.f<1):a.neighbors[0];
      partner=s.agents[id];
    }
    if((needs && (!partner||partner.cave.stock.f>=1)) || (isFund?!fund:!partner)) return null;
    const guard=t.action==='guard'||t.action==='watch';
    const source=t.action==='aid'?a.cave.stock:a.production;
    const keys=guard?[]:(t.resource==='all'?goods:[t.resource]).filter(r=>source[r]>1e-7);
    if(!guard && !keys.length) return null;
    const amount=guard?1:keys.reduce((z,r)=>z+source[r],0);
    return {t,guard,isFund,keys,amount,to:isFund?fund.id:partner.id};
  }
  function promise(a,x) {
    const {t,to}=x;
    if(x.guard) a.social.guard.push({to,frac:t.frac,cave:t.action==='watch'});
    else for(const r of x.keys) a.social[t.action][r].push({to,frac:t.frac});
  }
  function normalize(rows){
    const amount=rows.reduce((z,x)=>z+x.frac,0);
    if(amount>1) for(const x of rows) x.frac/=amount;
  }
  // Custo de oportunidade, benefício direto, reputação e complementaridade do pacto.
  // A utilidade contém uma estimativa do valor da relação futura. É um jogo local,
  // sem pressupor conhecimento de um equilíbrio geral ou de toda a trajetória futura.
  function valuation(s,a,b,x,y,rule){
    const cfg=s.cfg;
    const need=clamp((70-a.energy)/42);
    const receipt=y ? y.t.frac*(y.guard?1.8:Math.pow(y.amount,.65))*
                  (y.isFund ? .26 : y.to===a.id?1+need:.08) : 0;
    if(!x) return (me,peer)=>peer?receipt:0;
    const strength=rule?rule.opinion:b.trust;
    const target=x.isFund?s.world.funds[x.to]:s.agents[x.to];
    const theirNeed=x.isFund?3/(3+target.stock.f):clamp(1-target.cave.stock.f/4);
    const hunger=x.keys.includes('f')?need:0;
    const outlay=x.t.frac*(x.guard?1.8:Math.pow(x.amount,.65));
    const cost=(x.guard?cfg.disutility*(1+.78*need):1+.85*hunger*cfg.utility)+x.t.frac*.3;
    const altruism=cfg.altruism*a.solidarity*(.39+.37*theirNeed);
    const access=x.isFund && target.quota.min>0 ? .24:0;
    const direct=x.isFund ? .13+access:0;
    const sanction=cfg.pressure*(.18+.24*strength+.16*a.trust)*(rule?1.48:1);
    // A guarda simultânea do mesmo lugar tem retorno decrescente. Nas trocas diretas,
    // quem tem alta solidariedade valoriza mais a ajuda unilateral (compensatória),
    // enquanto os demais valorizam sobretudo a reciprocidade.
    const substitutes=y && ((x.guard && y.guard && x.to===y.to) ||
                          (!x.isFund && !y.isFund && !x.guard && !y.guard &&
                           x.to===b.id && y.to===a.id && a.solidarity>1.18));
    const joint=substitutes?-.32:.19+.34*strength;
    return (me,peer)=>{
      const returnEffect=y?(peer?joint:(substitutes ? .26:-.15*(1-strength))):.09*strength;
      const normCost=sanction*(peer||!y?1:.64);
      return (peer?receipt:0) + outlay*(me ? direct+altruism-cost+returnEffect : -normCost);
    };
  }
  function resolve(s,a,b,x,y,rule=null){
    const u=valuation(s,a,b,x,y,rule), v=valuation(s,b,a,y,x,rule);
    const m=[0,1,2,3].map(i=>[u(i<2,i%2===0),v(i%2===0,i<2)]);
    // Uma cláusula sem gatilho é inativa e não entra nas estatísticas.
    const g=(x||y)?play(s,m):solve(m,s.rng);
    if(x){tally(s,a,g.a,rule); if(g.a) promise(a,x)}
    if(y){tally(s,b,g.b,rule); if(g.b) promise(b,y)}
    return g;
  }

  function sample(s,items){
    let w=s.rng()*items.reduce((v,x)=>v+x[1],0);
    return (items.find(x=>(w-=x[1])<=0)||items[0])[0];
  }
  function propose(s,a,b){
    const vulnerability=clamp((85-Math.min(a.energy,b.energy))/35);
    const danger=(a.threat||0)+(b.threat||0);
    const f=s.world.funds[a.fund];
    const p=sample(s,[
      ['aid',.7+2*vulnerability],
      ['share',1.2+.35*s.cfg.altruism],
      ['fund',f?(a.fund===b.fund?1:.15)*(1+s.cfg.contribution+f.quota.min):0],
      ['trade',.55+Math.abs(a.skill.f-b.skill.f)],
      ['watch',.38+Math.min(2,danger)]
    ]);
    const x=.1+.05*Math.floor(5*s.rng()), y=.1+.05*Math.floor(4*s.rng());
    let ta,tb,label;
    if(p==='aid'){
      ta=tb=clause('aid',x,'need','f');
      label='Socorro mútuo · '+pct(x)+' das frutas se faltar ao outro';
    }else if(p==='share'){
      ta=tb=clause('give',x);
      label='Partilha mútua · '+pct(x)+' de cada produção';
    }else if(p==='trade'){
      const other=s.rng()<.6?'w':'k';
      const ra=a.skill.f>b.skill.f?'f':other, rb=ra==='f'?other:'f';
      ta=clause('give',x,'always',ra); tb=clause('give',y,'always',rb);
      label='Troca · A dá '+pct(x)+' de '+names[ra]+' e B dá '+pct(y)+' de '+names[rb];
    }else if(p==='fund'){
      ta=clause('deposit',x,'always','all',f.id); tb=clause('guard',y,'always','all',f.id);
      label='Fundo '+(f.id+1)+' · A deposita '+pct(x)+', B vigia '+pct(y)+' do tempo';
    }else{
      ta=clause('give',x); tb=clause('watch',y);
      label='Vigilância · A dá '+pct(x)+', B vigia a caverna de A por '+pct(y)+' do tempo';
    }
    // Antes do jogo de cumprimento há uma decisão de adesão. Um aceite unilateral
    // tem custo de negociação e não cria obrigações. A alternativa externa vale 0.
    function expected(a,b,own,other){
      const load=own.action==='watch'||own.action==='guard'?s.cfg.disutility:1;
      const insurance=(p==='aid'?1.2:1)*(.4+vulnerability*.5);
      const direct=(p==='watch'||p==='fund'?danger*.28:0);
      return other.frac*(.5+b.trust+insurance+direct)
            +own.frac*(.38*s.cfg.altruism*a.solidarity-load-.5*(1-b.trust));
    }
    const sign=play(s,[[expected(a,b,ta,tb),expected(b,a,tb,ta)],[-.022,0],[0,-.022],[0,0]]);
    if(sign.a&&sign.b) return {
      a:a.id,b:b.id,ta,tb,label,sign,kind:p,since:s.tick,
      until:s.tick+9+Math.floor(12*s.rng()),misses:0
    };
  }
  function pairUp(s) {
    s.pacts=s.pacts.filter(p=>s.tick<p.until&&p.misses<3);
    const occupied=new Set(s.pacts.flatMap(p=>[p.a,p.b]));
    const free=s.agents.filter(a=>!occupied.has(a.id));
    // Convites locais. A ordem sorteada evita vantagem sistemática de índices baixos.
    const attempts=Math.min(free.length,Math.ceil(s.agents.length*(s.tick===1 ? .25:.079)));
    for(let i=0;i<attempts;i++){
      const j=i+Math.floor(s.rng()*(free.length-i));
      [free[i],free[j]]=[free[j],free[i]];
      const a=free[i];
      if(occupied.has(a.id)) continue;
      const pool=[];
      for(const id of a.neighbors){
        if(occupied.has(id)) continue;
        const b=s.agents[id];
        pool.push([b,(.25+b.trust)/(1+near(a.cave,b.cave)/110)]);
        if(pool.length===4) break;
      }
      if(!pool.length) break;
      const b=sample(s,pool), p=propose(s,a,b);
      if(!p) continue;
      s.pacts.push(p); occupied.add(a.id); occupied.add(b.id);
      s.emit('pact',a.id,a.name+' e '+b.name+' firmaram um pacto.');
    }
  }
  function record(s,a,t) {
    if(!s.cfg.evolve) return;
    // Uma assinatura nominal não conta para a difusão. Cada pessoa tem um voto
    // por prática realmente cumprida e perde o voto após 22 períodos sem repeti-la.
    const key=[t.action,t.resource,t.when].join('/');
    if(!s.conventions[key]) s.conventions[key]={t: {...t,fund:-1},votes:{}};
    s.conventions[key].votes[a.id]={tick:s.tick,frac:t.frac};
  }
  function agreements(s){
    pairUp(s);
    for(const p of s.pacts){
      const a=s.agents[p.a], b=s.agents[p.b];
      const x=trigger(s,a,p.ta,b), y=trigger(s,b,p.tb,a);
      p.round=s.tick; p.activeA=!!x; p.activeB=!!y;
      const g=p.game=resolve(s,a,b,x,y);
      if(x&&g.a) record(s,a,p.ta);
      if(y&&g.b) record(s,b,p.tb);
      if((x&&!g.a)||(y&&!g.b)){
        const who=(x&&!g.a)?a:b, other=who===a?b:a;
        if(!p.misses) s.events.push({tick:s.tick,type:'betray',agent:who.id,text:who.name+' rompeu a promessa a '+other.name+'.'});
        p.misses++;
      } else if(x||y) p.misses=Math.max(0,p.misses-1);
    }
  }
  function norms(s){
    for(const rule of s.rules){
      if(rule.action==='access') continue;
      rule.opinion=rule.due?rule.support:.55;
      const affected=new Map();
      for(const a of s.agents){
        const x=trigger(s,a,rule);
        if(x) affected.set(a.id,x);
      }
      // Cada regra é geral. Para estimar o incentivo de adesão, comparamos
      // pares de vizinhos sujeitos à mesma cláusula, sem duplicar custos.
      for(const [id,x] of affected){
        const a=s.agents[id];
        affected.delete(id);
        const k=a.neighbors.find(i=>affected.has(i));
        const b=s.agents[k]||s.agents[a.neighbors[0]]||a;
        const y=affected.get(k);
        if(y) affected.delete(k);
        rule.game=resolve(s,a,b,x,y,rule);
      }
    }
  }
  function diffuse(s){
    if(!s.cfg.evolve) return;
    for(const [key,c] of Object.entries(s.conventions)){
      for(const [id,v] of Object.entries(c.votes)) if(s.tick-v.tick>=22) delete c.votes[id];
      const votes=Object.values(c.votes), n=votes.length;
      const fraction=n/s.agents.length;
      const current=s.rules.find(r=>r.convention===key);
      if(current) {
        current.prevalence=fraction;
        if(s.tick-current.since>=12 && (fraction<.10 || (current.due>10&&current.support<.25))){
          s.rules=s.rules.filter(r=>r!==current);
          c.cooldown=s.tick+16;
          s.events.push({tick:s.tick,type:'rule',agent:null,text:'Norma abandonada · '+current.label});
        }
      } else if(s.tick>=8 && n>=2 && fraction>=.22 && !(s.tick<c.cooldown)){
        // A conversão do costume em regra leva o percentual médio observado.
        const duplicate=s.rules.some(r=>r.action===c.t.action && r.when===c.t.when &&
          (r.resource===c.t.resource || r.resource==='all') && r.fund===-1);
        if(duplicate) continue;
        const frac=votes.reduce((v,x)=>v+x.frac,0)/n;
        const r=register(s,{...c.t,frac,convention:key,prevalence:fraction},true);
        s.events.push({tick:s.tick,type:'rule',agent:null,text:'Nova norma · '+r.label});
      }
    }
  }
  function begin(s){
    s.games=emptyStats();
    for(const fund of s.world.funds) fund.openStock={...fund.stock};
    for(const a of s.agents){
      a.social=instructions();
      a.obligations=a.fulfilled=0;
      a.baseProduction={...a.production};
      for(const z of a.ledger) {z.drawn=basket(); z.paid=basket()}
    }
    agreements(s); norms(s);
    for(const a of s.agents){
      for(const r of goods){
        normalize(a.social.give[r].concat(a.social.deposit[r]));
        normalize(a.social.aid[r]);
      }
      normalize(a.social.guard);
      const broken=a.obligations?(1-a.fulfilled/a.obligations):.5;
      a.social.betray=clamp((.3+.42*broken+.28*(1-a.trust)+.35*(1-a.energy/100))/
                        (.65+.42*s.cfg.pressure+.32*a.solidarity*s.cfg.altruism));
    }
  }
  function end(s){
    for(const a of s.agents){
      if(a.obligations) a.trust=.84*a.trust+.16*a.fulfilled/a.obligations;
      for(const r of goods) a.generated[r]=.8*a.generated[r]+a.baseProduction[r];
      for(const z of a.ledger) for(const r of goods) z.sum[r]=.8*z.sum[r]+z.paid[r];
    }
    s.cooperation=s.games.due?s.games.honored/s.games.due:0;
    diffuse(s);
  }
  return {init,begin,end,allow,put,take,ratio,solve};
})();
