/* AN-2 (#665): projetis com municao fabricada, tempo de voo e impacto real. */
const ArmasDistancia=(()=>{
  'use strict';
  const KINDS=new Set(['municao','recolherCaca','recolherDardo']);
  const on=s=>s.cfg.armasDistancia!==0;
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
  const types={bow:{range:130,speed:18,batch:5,w:.5,s:.15},dart:{range:85,speed:12,batch:2,w:.4,s:0}};
  const count=(s,k,n=1)=>{const T=s.tot??={};T[k]=(T[k]||0)+n};
  const local=(a,k)=> (a.stock[k]||0)+(dist(a,a.cave)<65?(a.cave.stock[k]||0):0);
  const round=(a,k)=>a.municao?.[k]||0;
  function equipped(s,a){return on(s)&&['bow','dart'].find(k=>s.econ.toolTier(a,k)>0&&round(a,k)>0)||null}
  function weapon(s,a,t){
    if(!on(s)||!t?.site||!['assault','hunt','raid'].includes(t.kind)||t.kind==='raid'&&t.site.kind!=='agent')return null;
    const d=dist(a,t.site);
    if(d<35||t.kind==='raid'&&d<=85)return null;
    return equipped(s,a);
  }
  function range(s,a,t,base){
    const k=weapon(s,a,t);return k?Math.max(base,types[k].range):base;
  }
  function options(s,a,ctx){
    if(!on(s))return;
    for(const [k,D] of Object.entries(types)){
      if(!s.econ.toolTier(a,k)||round(a,k)>=D.batch||local(a,'w')<D.w||local(a,'s')<D.s)continue;
      const site=local(a,'w')>(a.stock.w||0)||local(a,'s')>(a.stock.s||0)?a.cave:null;
      ctx.consider({kind:'municao',site,weapon:k,t:.25},(a.vAvg||1)*(round(a,k)? .6:1.6)-ctx.work(.25)-(site?ctx.travel(site):0));
    }
    for(const p of s.rangedPiles||[]){
      if(p.owner!==a.id||p.amount<=0||dist(a,p)>400)continue;
      const value=p.kind==='carcass'?p.amount*(ctx.V.m||1):.6;
      ctx.consider({kind:p.kind==='carcass'?'recolherCaca':'recolherDardo',site:p,t:.15},value-ctx.travel(p)-ctx.work(.15));
    }
  }
  const label=(s,a,t)=>[t.kind==='municao'?'Fabricando municao':t.kind==='recolherCaca'?'Recolhendo a presa':'Recuperando dardo','hunt'];
  function finish(s,a,t){
    if(t.kind==='municao'){
      const D=types[t.weapon];if(!D||local(a,'w')<D.w||local(a,'s')<D.s)return 0;
      for(const k of ['w','s'])if(D[k]){
        const q=s.econ.draw(a.stock,k,D[k]);
        if(q<D[k])s.econ.draw(a.cave.stock,k,D[k]-q);
        s.acc.input[k]+=D[k];
      }
      a.municao??={};a.municao[t.weapon]=round(a,t.weapon)+D.batch;
      count(s,'municaoFabricada_'+t.weapon,D.batch);return D.batch;
    }
    const p=t.site;if(!p||p.owner!==a.id||p.amount<=0||dist(a,p)>45)return 0;
    if(t.kind==='recolherDardo'){
      a.municao??={};a.municao.dart=round(a,'dart')+1;p.amount=0;count(s,'municaoRecuperada_dart');return 1;
    }
    const n=Math.min(p.amount,Math.max(0,s.econ.hand(a)-s.econ.load(a.stock)));
    if(n>0){s.econ.produce(s,a,'m',n);p.amount-=n;s.emit('hunt',a.id,a.name+' recolheu a presa.',n)}
    return n;
  }
  function visual(s,type,data){
    if(typeof s.visual==='function')s.visual(type,data);
    else (s.visualEvents??=[]).push({type,...data});
  }
  function launch(s,a,t){
    const k=weapon(s,a,t);if(!k||dist(a,t.site)>types[k].range)return false;
    const n=t.site,D=types[k],d=dist(a,n);
    a.municao[k]--;count(s,'municaoDisparada_'+k);count(s,'tiros');
    s.econ.wearTool(s,a,k,.025);
    a.energy=Math.max(0,a.energy-1);
    const shot={a,n,k,t,x0:a.x,y0:a.y,x1:n.x,y1:n.y,dist:d,
      start:s.frame,until:s.frame+Math.max(2,Math.ceil(d/D.speed)),dark:Life.isNight(s),strength:a.strength,skill:a.exp?.[n.kind==='animal'?'h':'violence']||0};
    (s.rangedShots??=[]).push(shot);t.shot=shot;
    a.weaponUsed=k;a.weaponUsedUntil=shot.until+8;
    Combate.noteHit(s,n,a);
    return true;
  }
  function impact(s,p){
    const {a,n,k,t}=p,D=types[k];
    let obstacles=0;
    for(let f=.12;f<.95;f+=.12)if(s.world.blockAt(p.x0+(p.x1-p.x0)*f,p.y0+(p.y1-p.y0)*f,n))obstacles++;
    const wall=n.kind==='agent'&&n.cave&&dist(n,n.cave)<45?(s.wallAt?.(n.cave)||0):0;
    const movement=dist({x:p.x1,y:p.y1},n);
    const chance=clamp(.94-.42*p.dist/D.range-.22*Number(p.dark)-.13*obstacles-.25*wall-.018*movement-(n.running?.12:0)+.15*(1-Math.exp(-p.skill/5)),.03,.96);
    const hit=!n.dead&&s.rng()<chance&&!((a.dentro||n.dentro)&&Dentro.separados(a,n)); // quem entrou na caverna com o tiro no ar nao e atingido
    count(s,'tiros_'+k);count(s,'tirosDist_'+(Math.floor(p.dist/30)*30));
    if(hit)count(s,'tirosAcertos');
    const data={de:a.id,em:n.id,arma:k,x0:p.x0,y0:p.y0,x1:hit?n.x:p.x1,y1:hit?n.y:p.y1,acertou:hit,guerra:t.why==='war'};
    visual(s,'tiro',data);
    let damage=0;
    if(n.kind==='animal'){
      s.acc.hunts++;count(s,'hunts');
      if(hit){
        n.hp-=1;damage=100/(Nature.SPECIES[n.species]?.hp||1);count(s,'hit');
        Combate.noteStrike(s,a,n,damage);Combate.noteHit(s,n,a);
        if(n.hp<=0){
          n.dead=true;n.cause='caça';s.acc.kills++;count(s,'kills');
          (s.rangedPiles??=[]).push({kind:'carcass',owner:a.id,x:n.x,y:n.y,amount:n.meat||0,until:s.frame+1200});
          if(!n.wild)Social.used(s,a,n,{got:0,kind:'slaughter'});
        }
      }
    }else if(!n.dead){
      Conduct.attacked(s,a,n,n);Combate.noteHit(s,n,a);
      s.acc.assaults=(s.acc.assaults||0)+1;s.violence??={assaults:0,deaths:0,why:{}};
      s.violence.assaults++;const why=t.why||'raid';s.violence.why[why]=(s.violence.why[why]||0)+1;
      if(hit){
        damage=(8+12*s.rng())*p.strength*(k==='bow'?1.2:1)*(t.lethal?2:1);
        Life.hurt(s,n,damage,'agressão',a);n.threat+=1;Combate.noteStrike(s,a,n,damage);
        if(n.dead)s.violence.deaths++;
        s.emit('attack',a.id,a.name+' atingiu '+n.name+' com '+(k==='bow'?'arco':'dardo')+'.',damage);
      }
      Conduct.witness(s,a,n,t.why==='defense'?'defense':'assault',n);
      if(t.why!=='defense')Social.raided(s,a,n,n,0);
    }
    if(k==='dart'&&!hit)(s.rangedPiles??=[]).push({kind:'dart',owner:a.id,x:p.x1,y:p.y1,amount:1,until:s.frame+600});
    else count(s,'municaoPerdida_'+k);
    visual(s,'golpe',{de:a.id,em:n.id,arma:k,acertou:hit,dano:damage,motivo:t.why||t.kind});
    p.done=true;p.hit=hit;
  }
  function frame(s){
    if(!on(s))return;
    s.visualEvents=[];
    const pending=[];
    for(const p of s.rangedShots||[]){if(p.until<=s.frame)impact(s,p);else pending.push(p)}
    s.rangedShots=pending;
    const piles=[];
    for(const p of s.rangedPiles||[]){
      if(p.amount<=0)continue;
      if(p.until<=s.frame||s.all[p.owner]?.dead){if(p.kind==='dart')count(s,'municaoPerdida_dart');continue}
      piles.push(p);
    }
    s.rangedPiles=piles;

  }
  function death(s,a){if(!on(s)||!a.municao)return;for(const k of Object.keys(types))if(round(a,k)){count(s,'municaoPerdida_'+k,round(a,k));a.municao[k]=0}}
  return {on,death,equipped,weapon,range,launch,frame,options,label,finish,KINDS};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'ArmasDistancia',ordem:100,mod:ArmasDistancia});
