'use strict';

// Uma família dinâmica é gravada com sufixo, nunca pela chave do prefixo.
// Nos nomes sem separador, o conjunto atual usa índices numéricos.
function counterValues(tot, key, family = false) {
  const values = tot || {};
  if (!family) return [Number(values[key]) || 0];
  const suffix = key.endsWith('_') ? /^.+$/ : /^\d+$/;
  return Object.entries(values)
    .filter(([name]) => name === key || name.startsWith(key) && suffix.test(name.slice(key.length)))
    .map(([, value]) => Number(value) || 0);
}

const moved = (tot, key, family) => counterValues(tot, key, family).some(n => Math.abs(n) > 1e-9);
const total = (tot, key, family) => counterValues(tot, key, family).reduce((a, b) => a + b, 0);
module.exports = {counterValues, moved, total};