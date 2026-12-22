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
  function summary(s){
    const t=s.tot||{};
    return {medias:+((t.posseSoma||0)/Math.max(1,t.posseN||0)).toFixed(2),fracas:t.posseFraca||0};
  }
  return {init,minute,summary};
})();
(globalThis.EntrevalesMods??=[]).push({nome:'PosseCaverna',ordem:200,mod:PosseCaverna});