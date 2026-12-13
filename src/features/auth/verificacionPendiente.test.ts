import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CODIGO_VIGENCIA_MS, ESPERA_REENVIO_MS, borrarPendiente, digitosDe, esperaReenvio, formatoMinutos,
  guardarPendiente, leerPendiente, pendienteTrasEnvio, vigenciaRestante,
} from './verificacionPendiente.ts';

function memoria() {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => { datos.set(k, v); },
    removeItem: (k: string) => { datos.delete(k); },
  };
}

test('guarda, lee y borra la verificación pendiente', () => {
  const almacen = memoria();
  guardarPendiente({ correo: 'ana@example.com', enviadoEn: 1000 }, almacen);
  assert.deepEqual(leerPendiente(almacen), { correo: 'ana@example.com', enviadoEn: 1000 });
  borrarPendiente(almacen);
  assert.equal(leerPendiente(almacen), null);
});

test('un valor alterado se descarta', () => {
  const almacen = memoria();
  almacen.setItem('qc-verificacion-pendiente', '{"correo":5}');
  assert.equal(leerPendiente(almacen), null);
  assert.equal(almacen.datos.size, 0);
  almacen.setItem('qc-verificacion-pendiente', 'no-json');
  assert.equal(leerPendiente(almacen), null);
});

test('la vigencia y la espera se cuentan desde el último envío', () => {
  assert.equal(vigenciaRestante(0, 1000), CODIGO_VIGENCIA_MS - 1000);
  assert.equal(vigenciaRestante(0, CODIGO_VIGENCIA_MS + 1), 0);
  assert.equal(esperaReenvio(0, 1000), ESPERA_REENVIO_MS - 1000);
  assert.equal(esperaReenvio(0, ESPERA_REENVIO_MS), 0);
});

test('sin envío aceptado no hay vigencia ni espera', () => {
  assert.equal(vigenciaRestante(null, 5), 0);
  assert.equal(esperaReenvio(null, 5), 0);
});

test('formato de minutos redondeado hacia arriba', () => {
  assert.equal(formatoMinutos(600_000), '10:00');
  assert.equal(formatoMinutos(545_001), '9:06');
  assert.equal(formatoMinutos(0), '0:00');
});

test('al pegar se conservan solo seis dígitos', () => {
  assert.deepEqual(digitosDe(' 12-34 56 78'), ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(digitosDe('ab'), []);
});

test('tras un envío rechazado no hay hora de envío', () => {
  assert.deepEqual(pendienteTrasEnvio('ana@example.com', true, 42), { correo: 'ana@example.com', enviadoEn: 42 });
  assert.deepEqual(pendienteTrasEnvio('ana@example.com', false, 42), { correo: 'ana@example.com', enviadoEn: null });
});
