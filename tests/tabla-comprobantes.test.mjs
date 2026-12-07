#!/usr/bin/env node
// Tabla comprobantes 2.0, columna IDEA (IDEA 2 SA): los códigos del sistema de IDEA tienen que quedar equivalentes
// al comprobante de Mis Comprobantes de ARCA, así cruzan (cruces 2 y 3).
import assert from 'node:assert/strict';
import { cargarApp } from './app-loader.mjs';

for (const archivo of ['index.html', 'MyIVA.dc.html']) {
  const app = cargarApp(archivo);
  const casos = [
    // [TC del subdiario, letra, código de ARCA en Mis Comprobantes]
    ['FC', 'A', '1'], ['ND', 'A', '2'], ['NC', 'A', '3'], ['FC', 'B', '6'], ['NC', 'B', '8'], ['FC', 'C', '11'],
    ['FC', 'A', '201'], ['NC', 'A', '203'], ['FC', 'E', '19'], ['NC', 'E', '21'], ['FC', 'M', '51'], ['NC', 'M', '53'],
    ['FC', 'T', '195'], ['ND', 'T', '196'], ['NC', 'T', '197'],
    ['TKFC', 'A', '81'], ['TKFC', 'B', '82'], ['TKFC', 'C', '111'], ['TKNC', 'A', '112'], ['TKNC', 'B', '113'], ['TKNC', 'C', '114'],
    ['TKND', 'A', '115'], ['TKND', 'B', '116'], ['LLP', 'A', '60'], ['LLP', 'B', '61'], ['TKFC A', '', '81']
  ];
  for (const [tc, letra, cod] of casos) {
    const lib = app.tipoLibro(tc, letra), arca = app.tipoArca(cod + ' - x');
    assert.ok(app.tipEquiv(lib, arca), `${archivo}: ${tc} ${letra} ≡ ARCA ${cod} (libro ${JSON.stringify(lib)} · ARCA ${arca.tc} ${arca.letra})`);
  }
  console.log('ok:', archivo, '— columna IDEA de la Tabla comprobantes 2.0 (', casos.length, 'casos )');
}
console.log('\nTodos los tests OK');
