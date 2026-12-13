import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPIRY_MARGIN_MS, createMemoryStorage, createSessionStore, type SessionEndReason } from './sessionStore.ts';

function setup(start = 1_000_000) {
  let now = start;
  const storage = createMemoryStorage();
  const store = createSessionStore(storage, () => now);
  const events: SessionEndReason[] = [];
  store.subscribe((reason) => events.push(reason));
  return { store, storage, events, advance: (ms: number) => { now += ms; } };
}

test('guarda solo el token y su vencimiento', () => {
  const { store, storage } = setup();
  store.save('jwt-1', 1800);
  assert.equal(store.token(), 'jwt-1');
  const raw = JSON.parse(storage.getItem('qc-access-token') ?? '{}') as Record<string, unknown>;
  assert.deepEqual(Object.keys(raw).sort(), ['expiresAt', 'token']);
});

test('descarta el token vencido y avisa una vez', () => {
  const { store, events, advance } = setup();
  store.save('jwt-1', 60);
  advance(60_000 - EXPIRY_MARGIN_MS);
  assert.equal(store.token(), null);
  assert.equal(store.token(), null);
  assert.deepEqual(events, ['expirada']);
});

test('varios 401 con el mismo token producen un solo aviso', () => {
  const { store, events } = setup();
  store.save('jwt-1', 1800);
  store.expire('jwt-1');
  store.expire('jwt-1');
  store.expire('jwt-1');
  assert.deepEqual(events, ['expirada']);
});

test('un 401 de un token anterior no cierra la sesión nueva', () => {
  const { store, events } = setup();
  store.save('jwt-nuevo', 1800);
  store.expire('jwt-viejo');
  assert.equal(store.token(), 'jwt-nuevo');
  assert.deepEqual(events, []);
});

test('el cierre de sesión limpia el almacenamiento', () => {
  const { store, storage, events } = setup();
  store.save('jwt-1', 1800);
  store.clear();
  assert.equal(storage.getItem('qc-access-token'), null);
  assert.equal(store.token(), null);
  assert.deepEqual(events, ['cerrada']);
});

test('un valor alterado se descarta', () => {
  const { store, storage } = setup();
  storage.setItem('qc-access-token', '{"token":123}');
  assert.equal(store.token(), null);
  assert.equal(storage.getItem('qc-access-token'), null);
});
