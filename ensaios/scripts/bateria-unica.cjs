/* Bateria única do Manus: a menor lista de partidas que responde todas as tarefas de teste abertas.
   Plano, medidas e critérios: docs/planos/PLANO_BATERIA_UNICA.md
   Uso, da raiz:
     node ensaios/scripts/bateria-unica.cjs conferir               confere o fatorial e se cada chave existe no motor
     node ensaios/scripts/bateria-unica.cjs lista [arquivo.json]   mostra ou grava a lista das partidas
     node ensaios/scripts/bateria-unica.cjs rodar <pasta> [blocos ou ids, ex.: V,C ou F01a,F01b] [filas=2] [minutos]
   'rodar' pula o que já tem arquivo pronto (pode ser interrompido e retomado) e não começa se faltar cena.
   'minutos' encurta todas as partidas: só para ensaio; o resultado curto não vale como resposta. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { spawn, execFileSync } = require('node:child_process');
const { C, BASE } = require('./cenarios-mecanicas.cjs');
const raiz = path.resolve(__dirname, '..', '..'), zero = t => Object.fromEntries(t.split(' ').map(k => [k, 0]));

// Onze grupos de mecanismos. No braço "desligado", todas as chaves do grupo valem 0.
const FATORES = {
  planejamento: ['planning', [169, 96, 128]],
  reificacao: ['reify reifyEstratos reifyReform', [159, 128, 50]],
  custoMoer: ['moerEsforco moerDor moerAreia moerFarinha', [406]],
  moinho: ['moinhoTempo moinhoPosse taxaMoagem', [406, 330]],
  vigia: ['vigiaBens vigiaMutua guardaBem torre', [405, 330]],
  lotacao: ['lotacao', [405, 96]],
  conservar: ['silo varal pote preservationChain racaoCurada resina cera destilar', [330, 96]],
  noiteFrio: ['geada mofo pavor', [331]],
  escrita: ['techManuals councilRecords councilBounded', [396, 331, 184]],
  obras: ['obrasFuncao poupanca ambienteObra', [396, 96]],
  sancaoTrato: ['shame myrdal habitoSancao', [51, 127]]
};
// 12 mundos: 4 sementes em 3 graus de fartura (também responde a #168).
const PRESETS = { comum: {}, farto: { scarcityF: .1, scarcityW: .15, scarcityS: .2 }, escasso: { scarcityF: .4, scarcityW: .45, scarcityS: .5 } };
const SEM = ['rio', 'campo', 'terra', 'a1'], MUNDOS = Object.keys(PRESETS).flatMap(p => SEM.map(s => [p, s]));
// Plackett-Burman de 12 linhas; a partida "b" é o espelho exato da "a", no mesmo mundo.
const G = [1, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0], PB = [...Array(11)].map((_, i) => G.map((_, j) => G[(j - i + 11) % 11])).concat([Array(11).fill(0)]);

const L = [], nomes = Object.keys(FATORES), add = (id, cena, semente, min, cfg, issues, nota) => L.push({ id, bloco: id[0], cena, semente, min, cfg, issues, nota });
add('V01', null, 'rio', 10, {}, [183], 'conferência das otimizações: exige a sonda-sombra (plano, seção 5)');
// [cena, minutos, sementes, braços, tarefas]
const semEscrita = zero(FATORES.escrita[0]);
for (const [cena, min, sem, bracos, issues] of [
  ['vila', 15, ['campo', 'terra'], { liga: {} }, [520, 396, 107, 96, 50]],
  ['oficina', 12, ['campo', 'terra'], { liga: {} }, [520]],
  ['poder', 15, ['campo', 'terra'], { liga: {} }, [520, 51, 128]],
  ['safra', 14, ['campo', 'terra'], { liga: {}, semMoinho: zero(FATORES.moinho[0]), semNada: { ...zero(FATORES.moinho[0] + ' ' + FATORES.custoMoer[0]), lavouraRisco: 0 } }, [520, 406, 502]],
  ['escrita', 20, ['campo', 'terra'], { liga: {}, desliga: semEscrita }, [520, 396, 184, 127]],
  ['mercador', 24, ['campo', 'terra'], { liga: {} }, [520, 156, 502]],
  ['fomeestado', 14, ['campo', 'terra'], { liga: {} }, [520, 502]],
  ['guerrafundo', 15, ['rio', 'campo', 'terra'], { liga: {}, desliga: { truceBloodLock: 0 } }, [520, 116, 107, 502]],
  ['noite', 12, ['campo', 'terra'], { liga: {} }, [405]],
  ['pesca', 15, ['campo', 'terra'], { liga: {} }, [502]],
  ['porto', 20, ['campo', 'terra'], { liga: {} }, [57, 107]]
]) for (const b in bracos) for (const s of sem) add('C-' + cena + '-' + b + '-' + s, cena, s, min, bracos[b], issues);
MUNDOS.forEach(([p, s], i) => { for (const lado of ['a', 'b']) {
  const nivel = PB[i].map(v => lado === 'a' ? v : 1 - v), off = nomes.filter((_, j) => !nivel[j]);
  add('F' + String(i + 1).padStart(2, '0') + lado, 'aldeia', s, 60, { ...PRESETS[p], ...zero(off.map(f => FATORES[f][0]).join(' ') || 'x_') }, [...new Set([...Object.values(FATORES).flatMap(f => f[1]), 140, 168, 152, 262, 56, 107, 50, 51])], p + (off.length ? '; desligados: ' + off.join(', ') : '; tudo ligado'));
} });
for (const x of L) delete x.cfg.x_;
[['comum', 'rio'], ['comum', 'terra'], ['farto', 'campo'], ['farto', 'a1'], ['escasso', 'rio'], ['escasso', 'campo']].forEach(([p, s], i) => add('K0' + (i + 1), null, s, 60, { ...PRESETS[p], knowledgeZero: 1 }, [328, 331], p + '; ninguém nasce sabendo'));

const falta = () => [...new Set(L.map(x => x.cena).filter(c => c && !C[c]))];
function conferir() {
  const erros = [], M = PB.concat(PB.map(r => r.map(v => 1 - v)));
  for (let j = 0; j < 11; j++) { if (M.reduce((v, r) => v + r[j], 0) !== 12) erros.push('fator desequilibrado: ' + nomes[j]);
    for (let k = 0; k < j; k++) { const n = M.filter(r => r[j] && r[k]).length; if (n !== 6) erros.push('par misturado: ' + nomes[j] + ' x ' + nomes[k] + ' (' + n + ')') } }
  const fonte = fs.readdirSync(raiz).filter(f => f.endsWith('.js') && !/^(editor|guide|app|bateria|laboratorio|bancada|analysis)\.js$|-prior\.js$/.test(f)).map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
  for (const k of new Set(L.flatMap(x => Object.keys(x.cfg)))) if (!new RegExp('(cfg|\\bc|\\bcfg)\\??\\.' + k + "\\b|'" + k + "'").test(fonte)) erros.push('chave que o motor não lê: ' + k);
  if (new Set(L.map(x => x.id)).size !== L.length) erros.push('id repetido');
  const n = {}; for (const x of L) n[x.bloco] = (n[x.bloco] || 0) + 1;
  console.log(L.length + ' partidas', n, L.reduce((v, x) => v + x.min, 0) + ' min simulados');
  console.log('cenas a escrever:', falta().join(', ') || 'nenhuma'); console.log(erros.length ? 'ERROS:\n' + erros.join('\n') : 'fatorial e chaves: certos'); return erros.length;
}
async function rodar(pasta, quais, filas, curto) {
  const fila = L.filter(x => !quais || quais.includes(x.bloco) || quais.includes(x.id)), sem = [...new Set(fila.map(x => x.cena).filter(c => c && !C[c]))];
  if (sem.length) { console.error('Faltam cenas em cenarios-mecanicas.cjs: ' + sem.join(', ')); return 1 }
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: raiz, encoding: 'utf8' }).trim(); fs.mkdirSync(pasta, { recursive: true }); fs.writeFileSync(path.join(pasta, 'lista.json'), JSON.stringify(L, null, 1)); let ruins = 0;
  const uma = x => new Promise(ok => {
    const saida = path.resolve(pasta, x.id + '.json'); if (fs.existsSync(saida)) return ok();
    const c = x.cena && C[x.cena], op = { ...(c ? { preparar: 's=>{' + BASE + c.faz + '}', choques: c.choques || [] } : {}), extra: true, sombra: x.bloco === 'V' || undefined, ficha: { id: x.id, bloco: x.bloco, issues: x.issues, nota: x.nota, commit } };
    const p = spawn(process.execPath, [path.join(__dirname, 'censo-mecanicas.cjs'), x.semente, String(curto || x.min), saida, x.id, JSON.stringify(x.cfg), JSON.stringify(op)], { cwd: raiz }); let e = '';
    p.stdout.on('data', d => process.stdout.write(d)); p.stderr.on('data', d => e += d);
    p.on('close', cod => { if (cod) { ruins++; fs.appendFileSync(path.join(pasta, 'falhas.log'), x.id + ' saiu com ' + cod + '\n' + e.slice(0, 3000) + '\n'); console.error('FALHOU ' + x.id) } ok() });
  });
  await Promise.all([...Array(filas)].map(async () => { while (fila.length) await uma(fila.shift()) })); return ruins ? 1 : 0;
}
module.exports = { L, FATORES, PRESETS, PB };
if (require.main === module) {
  const [, , cmd, a, b, f, m] = process.argv;
  if (cmd === 'conferir') process.exitCode = conferir() ? 1 : 0;
  else if (cmd === 'lista') a ? fs.writeFileSync(a, JSON.stringify(L, null, 1)) : L.forEach(x => console.log(x.id.padEnd(30), String(x.min).padStart(3) + ' min', x.semente.padEnd(6), x.nota || ''));
  else if (cmd === 'rodar' && a) rodar(a, b && b !== 'tudo' ? b.split(',') : null, +f || 2, +m || 0).then(c => process.exitCode = c);
  else { console.log('comandos: conferir | lista [arquivo] | rodar <pasta> [blocos|ids|tudo] [filas] [minutos]'); process.exitCode = 1 }
}
