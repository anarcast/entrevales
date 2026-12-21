/*
 * Auditoria aritmética de Conselhos.system, sem alterar as fontes do jogo.
 *
 * O ensaio monta estados mínimos com os campos que system lê e injeta, somente
 * na cópia em memória, uma sonda que devolve os canais já calculados (_ch).
 * Os fluxos de entrada reproduzem os incrementos feitos por social.js:
 *   - escambo:             flows.trade += got + back
 *   - pagamento com marca: flows.credit += got
 *   - emissão:             flows.credit += got
 *   - resgate:             flows.credit += paid
 * A quantidade "got" ou "paid" é o volume físico de UM lado; não há preços
 * nestes casos controlados.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = __dirname;
const fonte = fs.readFileSync(path.join(root, 'conselhos.js'), 'utf8');
const sonda = 'return { _ch: ch, _tot: tot, _own: own, predominante:';
const agulha = 'return { predominante:';
if (!fonte.includes(agulha)) {
  throw new Error('A sonda ficou desatualizada: não achei o retorno de Conselhos.system.');
}

// A substituição existe apenas nesta string em memória; conselhos.js não é escrito.
const Conselhos = Function(fonte.replace(agulha, sonda) + '\nreturn Conselhos;')();

function classificar(fluxo, extras = {}) {
  const s = {
    cons: {
      flowTot: { ...fluxo },
      rolesMin: {},
      stats: { regimeMin: { livre: 0, fichas: 0, plano: 0, jfi: 0 } },
      minutes: extras.minutes ?? 60,
      moneyMin: extras.moneyMin ?? 0,
      indVol: extras.indVol ?? 0,
      reinvMin: 0,
    },
  };
  const r = Conselhos.system(s);
  return {
    canaisCalculados: {
      troca: r._ch.troca,
      mercado: r._ch.mercado,
    },
    total: r._tot,
    producaoPropria: r._own,
    share: r.share,
    predominante: r.predominante,
    geral: r.geral,
    integracao: r.integracao,
    moeda: r.moeda,
    intermediacao: r.intermediacao,
  };
}

const casos = [];
function registrar(id, descricao, fluxo, extras = {}, nota = '') {
  casos.push({ id, descricao, entrada: { fluxo, ...extras }, resultado: classificar(fluxo, extras), nota });
}

registrar('sem_fluxo', 'Nenhuma circulação registrada; produção própria também zero.',
  {}, {}, 'O rótulo de ausência de dados é "autossubsistência".');

registrar('escambo_direto', 'Escambo sem revenda: got 4 + back 6 = 10 em flows.trade.',
  { trade: 10 }, {}, 'A metade de flows.trade resulta em 5 unidades físicas por lado, ignorando valores.');

registrar('compra_com_marca_existente', 'Compra paga com uma marca de terceiro: 2 bens entregues.',
  { credit: 2 }, {}, 'social.js incrementa flows.credit uma vez; system divide por dois.');

registrar('emissao_sem_resgate', 'Crédito novo: 2 bens entregues contra uma marca ainda não resgatada.',
  { credit: 2 }, {}, 'O mesmo incremento bruto do caso anterior. A dívida ainda existe.');

registrar('emissao_resgate_integral', 'Crédito novo de 2 bens, integralmente resgatado depois.',
  { credit: 4 }, {}, 'Emissão (2) + resgate (2), divididos por dois. Passa a contar 2.');

registrar('emissao_resgate_parcial', 'Crédito novo de 2 bens, com resgate parcial de 1.',
  { credit: 3 }, {}, 'Emissão (2) + resgate (1), divididos por dois. Resultado: 1,5.');

const antes = classificar({ trade: 10 }, { indVol: 5, minutes: 60 });
const depois = classificar({ trade: 20 }, { indVol: 5, minutes: 120 });
casos.push({
  id: 'revenda_e_escambo_posterior',
  descricao: '1º período: revenda de 5 no total de troca bruta 10. Depois entram 10 de escambo sem nova revenda.',
  entrada: {
    depoisDoPrimeiroPeriodo: { fluxo: { trade: 10 }, indVol: 5, minutes: 60 },
    acrescimoDoSegundoPeriodo: { fluxoDelta: { trade: 10 }, indVolDelta: 0, minutesDelta: 60 },
    acumuladoFinal: { fluxo: { trade: 20 }, indVol: 5, minutes: 120 },
  },
  resultado: {
    depoisDoPrimeiroPeriodo: antes,
    acrescimoAtribuido: {
      troca: +(depois.canaisCalculados.troca - antes.canaisCalculados.troca).toFixed(12),
      mercado: +(depois.canaisCalculados.mercado - antes.canaisCalculados.mercado).toFixed(12),
    },
    acumuladoFinal: depois,
  },
  nota: 'O acréscimo não é atribuído ao mercado: mercado = min(indVol, troca+fundo de crédito). O problema é o caráter histórico e a soma de quantidades heterogêneas, não uma falsa classificação de cada troca nova.',
});

const m0 = classificar({ trade: 10 }, { minutes: 60, moneyMin: 0 });
const m1 = classificar({ trade: 10 }, { minutes: 60, moneyMin: 60 });
casos.push({
  id: 'moeda_nao_altera_canais',
  descricao: 'O mesmo escambo com nenhum minuto ou todos os minutos com moeda reconhecida.',
  entrada: { fluxo: { trade: 10 }, semMoeda: { minutes: 60, moneyMin: 0 }, comMoeda: { minutes: 60, moneyMin: 60 } },
  resultado: { semMoeda: m0, comMoeda: m1, iguaisNosCanais: JSON.stringify(m0.share) === JSON.stringify(m1.share) },
  nota: 'moneyMin aparece no campo moeda, mas não altera a classificação atual (consistente com #108/#112).',
});

const g = classificar({ gift: 3 }, {});
const g2 = classificar({ gift: 3, own: 3 }, {});
casos.push({
  id: 'rotulo_autossubsistencia',
  descricao: 'Mesma dádiva de 3, sem produção própria retida e com produção própria retida igual a 3.',
  entrada: { semProducaoPropria: { fluxo: { gift: 3 }, own: 0 }, comProducaoPropria: { fluxo: { gift: 3 }, own: 3 } },
  resultado: { semProducaoPropria: g, comProducaoPropria: g2 },
  nota: 'O rótulo geral usa own >= tot, uma comparação entre estoque retido e fluxos, não uma fração da produção ou do consumo.',
});

const fontes = ['conselhos.js', 'social.js', 'estratos.js', 'analysis.js'];
const hashes = Object.fromEntries(fontes.map(nome => {
  const b = fs.readFileSync(path.join(root, nome));
  return [nome, crypto.createHash('sha256').update(b).digest('hex')];
}));

const saida = {
  ensaio: 'auditoria aritmética de Conselhos.system em casos controlados',
  geradoEm: new Date().toISOString(),
  observacao: 'Sem partidas e sem alteração das fontes. A sonda _ch existe apenas na cópia de conselhos.js avaliada em memória.',
  fontes: hashes,
  casos,
};
fs.writeFileSync(path.join(root, 'resultado-sistema-eleza.json'), JSON.stringify(saida, null, 2) + '\n', 'utf8');

const c = Object.fromEntries(casos.map(x => [x.id, x]));
console.log('Auditoria de Conselhos.system — casos controlados');
console.log('sem fluxo:', c.sem_fluxo.resultado.predominante, '/', c.sem_fluxo.resultado.geral);
console.log('escambo direto (trade=10): troca', c.escambo_direto.resultado.canaisCalculados.troca, 'mercado', c.escambo_direto.resultado.canaisCalculados.mercado);
console.log('compra com marca (credit=2): mercado', c.compra_com_marca_existente.resultado.canaisCalculados.mercado);
console.log('emissão sem resgate (credit=2): mercado', c.emissao_sem_resgate.resultado.canaisCalculados.mercado);
console.log('emissão + resgate integral (credit=4): mercado', c.emissao_resgate_integral.resultado.canaisCalculados.mercado);
console.log('emissão + resgate parcial (credit=3): mercado', c.emissao_resgate_parcial.resultado.canaisCalculados.mercado);
console.log('moeda altera canais?', c.moeda_nao_altera_canais.resultado.iguaisNosCanais, '| moeda 0→1:', m0.moeda, '→', m1.moeda);
console.log('dádiva 3, own 0:', g.geral, '| own 3:', g2.geral);
console.log('resultado:', path.join(root, 'resultado-sistema-eleza.json'));
