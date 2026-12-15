const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const win = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'dashboard', 'nepal_districts77.js'), 'utf8'), { window: win });
const M = win.NEA_MAP77;
test('map77: 77 districts with unique codes and names', () => {
  assert.equal(M.features.length, 77);
  assert.equal(new Set(M.features.map(f => f.c)).size, 77);
  assert.equal(new Set(M.features.map(f => f.n)).size, 77);
});
test('map77: Rasuwa, Nuwakot and Gorkha each present once', () => {
  ['Rasuwa', 'Nuwakot', 'Gorkha'].forEach(n => assert.equal(M.features.filter(f => f.n === n).length, 1));
});
test('map77: all coordinates are finite numbers and licence is marked unconfirmed', () => {
  M.features.forEach(f => assert.ok(f.r.length > 0 && f.r.every(r => r.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1])))));
  assert.equal(M.licence, 'to be confirmed');
  assert.equal(M.valid_on, '2024-03-14');
});
