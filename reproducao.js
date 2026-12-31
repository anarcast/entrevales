/* Decisões reprodutivas limitadas pela reserva doméstica e pela exposição.
   Lotação pode motivar votação local de endogamia ou fissão. */
const Reproducao=(()=>{
  'use strict';
  const {min,max}=Math,FPM=120;
  const active=s=>s.cfg.controleReprodutivo!==0;
  const clamp=x=>max(0,min(1,x));
  const stats=s=>s.reproducao??={adiamentos:0,votos:0,endogamia:0,fissoes:0,saidas:0};
  const householdCache=new WeakMap();
  function need(s,a){
    // Somam-se as necessidades percebidas pelos adultos da mesma casa.
    // Todos os candidatos avaliados no mesmo frame compartilham essa leitura.
    let cached=householdCache.get(s);
    if(!cached||cached.frame!==s.frame){
      const homes=new Map();
      for(const b of s.agents)if(!b.dead&&b.adult)homes.set(b.cave,(homes.get(b.cave)||0)+Social.needOf(s,b));
      cached={frame:s.frame,homes};householdCache.set(s,cached);
    }
    return cached.homes.get(a.cave)||Social.needOf(s,a);
  }
  function guardado(s,a){
    const food=s.econ.foodOf(a.cave.stock);
    // Reserva (R1-5, #510): conta também a comida que a pessoa leva consigo e o que o fundo guarda em seu nome, não só o abrigo. cfg.reproSemPortao=0 volta à conta antiga.
    let have=food;
    if(s.cfg.reproSemPortao!==0){have+=s.econ.foodOf(a.stock);for(const f of s.world.funds||[])if(f.built&&f.stock&&a.ledger?.[f.id]?.sum>0)have+=.3*min(a.ledger[f.id].sum,s.econ.foodOf(f.stock))}
    return have;
  }
  // Meta de reserva: antes era sempre o dobro da necessidade da casa, e quase nenhuma casa chega lá (a prontidão média era 0,34 mesmo em tempo bom).
  // Agora a pessoa compara com o que costuma ter: adia quando está pior do que o seu normal. O costume nunca passa do dobro da necessidade nem desce de um quarto disso, para a fome crônica não virar normal.
  function meta(s,a){const cheia=2*need(s,a);return umaVez(s)&&a.reservaCostume!=null?max(.25*cheia,min(cheia,a.reservaCostume)):cheia}
  function pressure(s,a){
    if(!active(s))return {reserve:1,stress:0};
    const reserve=clamp(guardado(s,a)/meta(s,a));
    const stress=clamp(.4*(a.thermalStress||0)+.12*(a.chill||0)+.25*(a.threat||0)+.25*(a.danger||0));
    return {reserve,stress};
  }
  function readiness(s,a){
    if(!active(s))return 1;
    const p=pressure(s,a);
    return p.reserve*(1-p.stress);
  }
  function libido(s,a){return active(s)?.15+.85*readiness(s,a):1}
  // A mesma falta de comida era descontada até quatro vezes no caminho de ter um filho: na vontade de procurar par (duas), na aceitação e de novo na concepção.
  // Agora cada decisão a pesa uma vez: quem procura par já pesa a comida em economy.js, quem aceita pesa em mateUtility, e depois de o casal decidir só o corpo conta (desnutrição, em life.js).
  // cfg.reproUmaVez=0 volta à conta repetida e à meta fixa.
  const umaVez=s=>s.cfg.reproUmaVez!==0;
  function procura(s,a){return umaVez(s)?1:libido(s,a)}
  function unionAllowed(s,a,b){
    // Sem portão (R1-5): a prontidão dos dois pesa como custo da cláusula de exclusividade (ver social.js clauseValue); aqui só barra quem está em ruína (prontidão < .08).
    if(s.cfg.reproSemPortao!==0)return !active(s)||(readiness(s,a)>=.08&&readiness(s,b)>=.08);
    return !active(s)||(readiness(s,a)>=.75&&readiness(s,b)>=.75);
  }
  function conception(s,f,m){
    if(!active(s))return 1;
    const ready=min(readiness(s,f),readiness(s,m));
    if(ready<(s.cfg.reproSemPortao!==0?.25:.5))stats(s).adiamentos++;
    if(umaVez(s))return 1;
    // Adiar sob falta de reserva ou estresse elevado; o caso marginal mantém
    // espaço para erro de previsão e preferências do casal.
    if(s.cfg.reproSemPortao!==0)return max(.1,ready); // prontidão multiplica a chance, sem corte
    return ready<.5?0:ready;
  }
  function minute(s){
    if(active(s)&&umaVez(s))for(const a of s.agents)if(a.adult&&a.cave){const g=guardado(s,a);a.reservaCostume=a.reservaCostume==null?g:.93*a.reservaCostume+.07*g} // uns quinze minutos de lembrança
    if(!active(s)||!s.cfg.evolve)return;
    for(const g of s.groups){
      if((g.reproVoteAt||0)>s.frame)continue;
      const members=g.members.map(id=>s.all[id]).filter(a=>a?.adult&&!a.dead);
      if(members.length<2)continue;
      const crowded=members.filter(a=>Works.crowdOf(s,a.cave)>1);
      if(!crowded.length)continue;
      const proposer=crowded.reduce((a,b)=>Works.crowdOf(s,b.cave)>Works.crowdOf(s,a.cave)?b:a);
      g.reproVoteAt=s.frame+10*FPM;
      const over=a=>max(0,Works.crowdOf(s,a.cave)-1);
      const outsider=a=>s.agents.some(b=>!b.dead&&b.adult&&b.group!==g.id&&b.group>=0&&Math.hypot(b.x-a.x,b.y-a.y)<250);
      const ballots=new Map(members.map(a=>[a.id,over(a)+.3*(a.cul[4]||0)>.4+(outsider(a)?.2:0)]));
      const yes=[...ballots.values()].filter(Boolean).length;
      const prior=s.rules.find(r=>r.scope===g.id&&r.kind==='endogamy');
      if(!prior&&yes>0){
        const v=Polity.tally(s,g,'juizo',yes,members.length,ballots);
        stats(s).votos++;s.acc.votes++;
        if(v.ok){
          const opposite=s.rules.find(r=>r.scope===g.id&&r.kind==='exogamy');
          if(opposite)s.rules=s.rules.filter(r=>r!==opposite);
          Social.register(s,'endogamy',0,true,{scope:g.id});
          stats(s).endogamia++;
          s.emit('vote',proposer.id,g.name+' aprovou endogamia devido à lotação dos abrigos.',1,proposer.x,proposer.y);
          continue;
        }
      }
      if(s.cfg.quotaFission===0)continue;
      // A opção de sair precisa ser desejada por mais de uma pessoa e
      // aprovada na votação; reutiliza a mesma memória de saída das cotas.
      const willing=crowded.filter(a=>over(a)+(1-readiness(s,a))*.4>(a.cul[4]||0)+.45);
      if(willing.length<2||willing.length===members.length)continue;
      const fissionBallots=new Map(members.map(a=>[a.id,willing.includes(a)||over(a)>.15]));
      const fyes=[...fissionBallots.values()].filter(Boolean).length;
      const vote=Polity.tally(s,g,'juizo',fyes,members.length,fissionBallots);
      stats(s).votos++;s.acc.votes++;
      if(vote.ok){
        for(const a of willing){a.adopt.delete(g.id);Regras.of(s,a).exodus={gid:g.id,until:s.tick+10}}
        const t=stats(s);t.fissoes++;t.saidas+=willing.length;
        s.emit('vote',proposer.id,g.name+' aprovou fissão após a pressão de lotação.',1,proposer.x,proposer.y);
      }
    }
  }
  function summary(s){return active(s)?{...stats(s)}:{}}
  return {need,pressure,readiness,libido,procura,unionAllowed,conception,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Reproducao',ordem:160,mod:Reproducao});