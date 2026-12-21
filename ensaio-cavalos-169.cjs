// Sondas sem sorteios. As contagens se referem a cavalos ainda selvagens no evento.
function instrument(source) {
  const sites = [
    ['n.dead=true;m.kills++;', 'n', 'caca'],
    ['prey.dead=true;wolf.food=', 'prey', 'predador'],
    ['n.dead = true; n.starved = true;', 'n', 'fome'],
    ['n.dead = true; old++;', 'n', 'velhice'],
    ['n.wild=false;n.pen=t.pen;', 'n', 'domesticacao'],
  ];
  for (const [site, animal, cause] of sites) {
    if (source.split(site).length !== 2) throw Error('Rever sonda de ' + cause);
    source = source.replace(site, `if(${animal}.species==='cavalo'&&${animal}.wild)horseEvents.${cause}++;` + site);
  }
  return source;
}

function countWild(world) {
  return world.animals.filter(n => n.species === 'cavalo' && n.wild && !n.dead).length;
}

module.exports = { instrument, countWild };
