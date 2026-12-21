const fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8');
const files=read('build.ps1').match(/^\$order = (.*)$/m)[1].match(/[\w-]+\.js/g);
const src=files.slice(files.indexOf('world.js'),files.indexOf('economy.js')+1).map(read).join(';\n');
const seed=process.argv[2]||'a1';
for(const oferta of [false,true]){
  const mark='if (diet !== \'carne\') {';
  if(!src.includes(mark))throw Error('Rever a sonda de pastagem');
  const obs={seed,oferta,passagens:0,semPasto:0,semLoteFertil:0,deficit:0,fome:0,erro:0};
  function sample(w,n){
    if(n.species!=='tartaruga'||!n.wild)return;
    const c=w.cellAt(n.x,n.y);let stock=0,cap=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const q=w.cells[(c.r+dy)*w.cols+c.c+dx];if(!q||Math.abs(q.c-c.c)>1)continue;
      stock+=q.veg;cap+=q.vegMax;
    }
    obs.passagens++;if(stock<.001)obs.semPasto++;if(cap<.001)obs.semLoteFertil++;
    if(oferta&&stock<.12){obs.deficit+=.12-stock;c.veg+=.12-stock}
  }
  const {World,Economy}=Function('sample','obs',src.replace(mark,'sample(W,n);'+mark).replace('n.starved = true;', "n.starved = true;if(n.species==='tartaruga'&&n.wild)obs.fome++;")+';return {World,Economy}')(sample,obs);
  const cfg={...Economy.defaults(),seed},w=World.make(cfg);
  cfg.population=Math.min(cfg.population,w.caves.length);
  const s=Economy.create(cfg,w,World.random(seed+'sim'));
  const living=()=>w.animals.filter(n=>n.wild&&!n.dead&&n.species==='tartaruga').length;
  obs.inicio=living();
  for(let i=0;i<90;i++){Economy.step(s);obs.erro=Math.max(obs.erro,Math.abs(s.stats.error))}
  obs.fim=living();console.log(JSON.stringify(obs));
}
