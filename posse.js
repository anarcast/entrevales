/* Posse da caverna (SPEC §25.1, Issue #77): c.recog (0 a 1) é o quanto a vizinhança trata a caverna como de quem a ocupa, como l.recog nas
     terras (lands.js). Sobe com a confiança dos vizinhos a <300 px no ocupante (Social.rel, média), com o status dele (a.status) e com a defesa
     que ele mantém; cai com a distância cultural. Com o tempo, recog = .75·recog + .25·bruto. O efeito material é pequeno e honesto: soma
     .15·recog à defesa da caverna (s.wallAt), então quem é reconhecido é mais difícil de saquear, e a caverna sem reconhecimento (recog<.4)
     vira alvo mais barato. Nenhuma regra de propriedade prévia: o reconhecimento sai das relações. cfg.posseCaverna=0 desliga. */
const PosseCaverna = (() => {
  'use strict';
  const {min,max,hypot}=Math;
  const clamp=(x,l=0,h=1)=>min(h,max(l,x));
  let wrapped=null;
  function wrap(s){
    if(wrapped===s||!s.wallAt)return;wrapped=s;
    const base=s.wallAt;
    s.wallAt=site=>base(site)+(s.cfg.posseCaverna===0||site?.kind!=='cave'?0:.15*(site.recog||0));
  }
  function init(s){}
  function minute(s){
    if(s.cfg.posseCaverna===0)return;
    wrap(s);
    if(s.tick%5===0)perimetro(s);
    if(s.tick%5)return;
    const seen=new Set();
    for(const a of s.agents){
      const c=a.cave;if(!c||a.dead||!a.adult||seen.has(c))continue;seen.add(c);
      let sum=0,n=0;
      for(const b of s.agents){
        if(b===a||b.dead||!b.adult||b.cave===c||hypot(b.x-c.x,b.y-c.y)>300)continue;
        sum+=clamp(Social.rel(b,a.id)*(1-.5*(Life.estrangement?Life.estrangement(b,a):0)));n++;
      }
      const rep=clamp((a.status||0)/3);
      const raw=n?clamp(.65*sum/n+.2*rep+.15*clamp(s.wallAt(c))):clamp(.2*rep+.15*clamp(s.wallAt(c))+.3);
      const first=c.recog==null;
      c.recog=first?raw:.75*c.recog+.25*raw;
      const T=s.tot??={};T.posseN=(T.posseN||0)+1;T.posseSoma=(T.posseSoma||0)+c.recog;if(c.recog<.4)T.posseFraca=(T.posseFraca||0)+1;
    }
  }
  // Perímetro de 120 px (SPEC §24.1-24.2, Issue #87): quem fica a menos de 120 px de uma caverna ocupada sem ser de dentro (outra caverna, sem laço >1 com
  // o ocupante, fora do grupo dele, sem vínculo de Social.bound) por mais de 2 passadas (10 min) comete invasão (landTrespass). O flagrante depende da
  // geometria da entrada (TC_mensuração): chance .25 + .5·entryDef (portão e armadilha afunilam) + .2·recog. Flagrado, o ocupante o reprova (observe
  // negativo, peso proporcional ao reconhecimento) e guarda rancor (.1 + .2·recog); com recog >.5 a vizinhança que vê (a <300 px) o reprova também,
  // o que baixa a opinião de todos sobre o invasor (efeito só social, sem expulsão física). Sem recog, o flagrante não gera sanção coletiva: a posse não é reconhecida.
  function perimetro(s){
    const seen=new Set();
    for(const o of s.agents){
      const c=o.cave;if(!c||o.dead||!o.adult||seen.has(c))continue;seen.add(c);
      const dw=c.dwell??=new Map();
      for(const a of s.agents){
        if(a===o||a.dead||!a.adult||a.cave===c){dw.delete(a.id);continue}
        if(hypot(a.x-c.x,a.y-c.y)>120){dw.delete(a.id);continue}
        if((a.ties.get(o.id)||0)>1||(a.group>=0&&a.group===o.group)||Social.bound?.(s,o,a)){dw.delete(a.id);continue}
        const n=(dw.get(a.id)||0)+1;dw.set(a.id,n);
        if(n<3||n%3)continue;
        const T=s.tot??={};
        T.landTrespass=(T.landTrespass||0)+1;T.cavaInvasao=(T.cavaInvasao||0)+1;
        const rc=c.recog||0;
        if(s.rng()>.25+.5*(c.entryDef||0)+.2*rc)continue;
        T.cavaFlagrante=(T.cavaFlagrante||0)+1;
        Social.observe(s,o,a.id,false,.4+.8*rc);Social.grudge(o,a.id,.1+.2*rc);
        if(rc>.5){
          for(const b of s.agents)if(b!==a&&b!==o&&!b.dead&&b.adult&&hypot(b.x-c.x,b.y-c.y)<300)Social.observe(s,b,a.id,false,.3*rc);
          T.cavaReprovado=(T.cavaReprovado||0)+1;
        }
      }
    }
  }
  function summary(s){
    const t=s.tot||{};
    return {medias:+((t.posseSoma||0)/Math.max(1,t.posseN||0)).toFixed(2),fracas:t.posseFraca||0,invasoes:t.cavaInvasao||0,flagrantes:t.cavaFlagrante||0,reprovados:t.cavaReprovado||0};
  }
  return {init,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'PosseCaverna',ordem:200,mod:PosseCaverna});