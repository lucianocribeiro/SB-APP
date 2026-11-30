#!/usr/bin/env node
// COD-01 (auditoría 2026-11-30): guardar la ficha de un cliente no puede pisar lo que otra persona guardó en otro cliente.
// También verifica que index.html y MyIVA.dc.html sigan idénticos (COD-03).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargarApp } from './app-loader.mjs';

const leer = (f) => readFileSync(new URL('../' + f, import.meta.url));
assert.ok(leer('index.html').equals(leer('MyIVA.dc.html')), 'index.html y MyIVA.dc.html tienen que ser idénticos');

// Supabase falso: una tabla config en memoria.
const falsoSb = (config) => ({
  from: () => ({
    select: () => ({ eq: (_, clave) => ({ maybeSingle: async () => ({ data: clave in config ? { valor: config[clave] } : null, error: null }) }) }),
    upsert: async (row) => { config[row.clave] = JSON.parse(JSON.stringify(row.valor)); return { error: null }; }
  })
});

for (const archivo of ['index.html', 'MyIVA.dc.html']) {
  const app = cargarApp(archivo);
  app.lsSet = (_, v) => v;
  app._user = { id: 'u1' };

  // Este navegador cargó la ficha con A y B; mientras tanto otra persona guardó C y cambió B.
  const config = { clientes_ficha: { A: { mails: ['a@x.com'] }, B: { cierre: '30/06' }, C: { mails: ['c@x.com'] } } };
  app.sb = () => falsoSb(config);
  app.state.cliFicha = { A: { mails: ['a@x.com'] }, B: { cierre: '31/12' } };

  await app.guardarFicha(Object.assign({}, app.state.cliFicha, { A: { mails: ['nuevo@x.com'] } }));
  assert.deepEqual(config.clientes_ficha, { A: { mails: ['nuevo@x.com'] }, B: { cierre: '30/06' }, C: { mails: ['c@x.com'] } }, archivo + ': sólo cambia A');
  assert.deepEqual(app.state.cliFicha, config.clientes_ficha, archivo + ': el navegador queda con lo de la base');

  // Renombre: se borra la clave vieja y aparece la nueva, sin tocar las demás.
  const base = app.state.cliFicha, ren = Object.assign({}, base, { A2: base.A });
  delete ren.A;
  config.clientes_ficha.D = { cierre: '31/03' };
  const final = await app.configMerge('clientes_ficha', base, ren);
  assert.deepEqual(Object.keys(final).sort(), ['A2', 'B', 'C', 'D'], archivo + ': renombre sin pisar a otros');

  // Sin fila en la base: se escribe el mapa completo.
  delete config.clientes_sistema;
  await app.guardarSistema('A2', 'Catedral', true);
  assert.equal(config.clientes_sistema.A2, 'Catedral', archivo + ': crea clientes_sistema');
}
console.log('config-merge: OK');
