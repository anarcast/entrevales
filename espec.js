/* Especialização emergente de grupos (SPEC grupos, Issue #181, etapa de leitura). Cada grupo ganha g.basis, cinco frações lidas do que os membros fazem,
     sem escolher o tipo de grupo: kin (fração de pares de membros aparentados, amostra de até 80 pares), craft (fração de membros em tarefa de ofício),
     defense (em tarefa de defesa ou guerra), politic (em tarefa de pacto, terra ou fundo) e place (concentração espacial = 1 − raio médio de moradia/400).
     Quando um eixo domina (≥ .50) por 15 min seguidos e o grupo tem o tamanho mínimo (clã 5, guilda 4, exército 4, partido/movimento 4, aldeia 8),
     o grupo recebe g.espec = clã, guilda, exército, partido (se há Estado vivo, senão movimento) ou aldeia; sai quando o eixo cai abaixo de .35 (histerese).
     Só leitura: nenhum efeito sobre o jogo ainda (a priorização de herança, ofício, alistamento e voto vem em tarefas seguintes). Medidas: Espec.summary(s)
     {clas, guildas, exercitos, partidos, movimentos, aldeias}, s.tot.especNasceu / especMorreu. cfg.espec=0 desliga. */
const Espec = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const FPM=120;
  const MIN={kin:5,craft:4,defense:4,politic:4,place:8};
  const LABEL={kin:'clã',craft:'guilda',defense:'exército',place:'aldeia'};
  const CRAFT=new Set(['craft','smelt','forge','tendsmithy','buildsmithy','process','cook','repair','fletch','digore','trainhorse']);
  const DEFENSE=new Set(['guard','assault','raid','muster','march','patrol','extinguish']);
  const POLIT=new Set(['formPact','landrule','claimland','commonize','fund','foundfund','contribute','redistribute']);
  const tally=(s,k,n=1)=>{const t=s.tot??={};t[k]=(t[k]||0)+n};
  function basisOf(s,g){
    const ms=g.members.map(id=>s.all[id]).filter(m=>m&&!m.dead&&m.adult);
    if(ms.length<2)return null;
    let pairs=0,kin=0;
    for(let i=0;i<ms.length&&pairs<80;i++)for(let j=i+1;j<ms.length&&pairs<80;j++){pairs++;if(Life.kin(ms[i],ms[j]))kin++}
    const f=set=>ms.filter(m=>set.has(m.task?.kind)).length/ms.length;
    const cx=ms.reduce((v,m)=>v+m.x,0)/ms.length,cy=ms.reduce((v,m)=>v+m.y,0)/ms.length;
    const rad=ms.reduce((v,m)=>v+hypot(m.x-cx,m.y-cy),0)/ms.length;
    return {n:ms.length,kin:pairs?kin/pairs:0,craft:f(CRAFT),defense:f(DEFENSE),politic:f(POLIT),place:max(0,min(1,1-rad/400))};
  }
  function init(s){}
  function minute(s){
    if(s.cfg.espec===0||s.tick%5)return;
    const state=!!(s.est?.states||[]).some(t=>!t.dead);
    for(const g of s.groups||[]){
      const b=basisOf(s,g);if(!b){g.espec=null;continue}
      g.basis={kin:b.kin,craft:b.craft,defense:b.defense,politic:b.politic,place:b.place};
      let ax=null,v=0;for(const k of ['kin','craft','defense','politic','place'])if(b[k]>v){v=b[k];ax=k}
      const ok=ax&&v>=.5&&b.n>=MIN[ax];
      g._esp??={ax:null,since:0};
      if(ok){
        if(g._esp.ax!==ax){g._esp={ax,since:s.frame}}
        else if(!g.espec&&s.frame-g._esp.since>=15*FPM){
          g.espec=ax==='politic'?(state?'partido':'movimento'):LABEL[ax];tally(s,'especNasceu');tally(s,'espec_'+g.espec);
          s.emit('rule',g.leader??null,g.name+' passou a se organizar como '+g.espec+' ('+Math.round(100*v)+'% do eixo dominante).',1);
        }
      }else{
        g._esp={ax:null,since:s.frame};
        if(g.espec&&v<.35){tally(s,'especMorreu');g.espec=null}
      }
    }
  }
  function summary(s){
    const c={clã:0,guilda:0,exército:0,partido:0,movimento:0,aldeia:0};
    for(const g of s.groups||[])if(g.espec&&c[g.espec]!=null)c[g.espec]++;
    return {clas:c['clã'],guildas:c.guilda,exercitos:c['exército'],partidos:c.partido,movimentos:c.movimento,aldeias:c.aldeia};
  }
  return {init,minute,summary,basisOf};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'Espec',ordem:260,mod:Espec});