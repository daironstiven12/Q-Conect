import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpError } from '../../../services/api/httpClient.ts';
import { toUiError } from './destinationErrors.ts';
import { coordinatesText, departmentName, mapHref, municipalityName, normalizeName, optionalText, orderedPhotos, pageCount, positiveInt, primaryPhoto, textOrNoData, uniqueByName } from './destinationView.ts';
import type { TouristDestinationDto } from '../../territorial-map/api/schemas.ts';

const photo = (id: number, is_primary: boolean) => ({ id, node_id: 5, url: `/p/${id}`, mime_type: 'image/png', file_size_bytes: 1, description: null, is_primary, created_at: '' });

const dest = (latitude: number | null, longitude: number | null): TouristDestinationDto => ({
  id: 3,
  node: { id: 5, name: 'X', node_type: { id: 1, code: 'tourist_attraction', name: 'A' }, municipality: null, location_reference: null, latitude, longitude, altitude: null, gps_precision: null },
  category: { id: 1, code: 'natural', name: 'Natural' },
  description: null,
  additional_observations: null,
  verification_status: { id: 1, code: 'pending', name: 'Pendiente' },
  photos: [],
});

test('un dato nulo o vacío se muestra como no registrado, nunca como cero', () => {
  assert.equal(textOrNoData(null), 'Sin dato registrado');
  assert.equal(textOrNoData('  '), 'Sin dato registrado');
  assert.equal(coordinatesText(dest(null, null)), null);
  assert.equal(coordinatesText(dest(0, -76.5)), '0.000000, -76.500000');
});

test('el enlace al mapa usa el id real del nodo', () => {
  assert.equal(mapHref(dest(5.69, -76.65)), '/mapa-turistico?nodo=5');
});

test('la foto principal va primero; sin fotos no hay portada', () => {
  assert.deepEqual(orderedPhotos([photo(1, false), photo(2, true)]).map((p) => p.id), [2, 1]);
  assert.equal(primaryPhoto([photo(1, false), photo(2, true)])?.id, 2);
  assert.equal(primaryPhoto([]), null);
});

test('texto vacío del formulario se envía como null; los parámetros de URL inválidos se ignoran', () => {
  assert.equal(optionalText('   '), null);
  assert.equal(optionalText(' Hola '), 'Hola');
  assert.equal(positiveInt('3'), 3);
  for (const bad of [null, '', '0', '-2', '1.5', 'abc']) assert.equal(positiveInt(bad), undefined);
  assert.equal(pageCount(0, 12), 1);
  assert.equal(pageCount(13, 12), 2);
});

test('los errores técnicos usan un texto fijo y la cancelación no se muestra', () => {
  assert.equal(toUiError(new HttpError('solicitud_cancelada', 'x')).cancelled, true);
  assert.match(toUiError(new HttpError('red_no_disponible', 'x')).message, /conexión/);
  assert.match(toUiError(new HttpError('error_servidor', 'Internal', 500)).message, /servidor no pudo/);
  assert.equal(toUiError(new HttpError('demasiadas_solicitudes', 'Demasiadas solicitudes.', 429)).message, 'Demasiadas solicitudes.');
  const ui = toUiError(new HttpError('datos_invalidos', 'x', 422, { body: ['Field required'] }));
  assert.equal(ui.message, 'Los datos enviados no son válidos.');
});

test('un nodo de tipo municipio es su propio municipio; otro sin municipio queda sin dato', () => {
  const base = dest(null, null).node;
  assert.equal(municipalityName({ ...base, name: 'Nuquí', node_type: { id: 1, code: 'municipality', name: 'Municipio' } }), 'Nuquí');
  assert.equal(municipalityName(base), null);
});

test('enlace anterior: solo abre un destino con nombre exacto y único, sin tildes ni mayúsculas', () => {
  const d = (id: number, name: string) => ({ id, node: { name } });
  const items = [d(1, 'Malecón del Río Atrato'), d(2, 'Tutunendo'), d(3, 'Río Tadocito'), d(4, 'Plaza  de Mercado'), d(5, 'Plaza de mercado')];
  assert.equal(normalizeName('  Río   ATRATO '), 'rio atrato');
  assert.equal(uniqueByName(items, 'tutunendo')?.id, 2);
  assert.equal(uniqueByName(items, 'Rio Tadocito')?.id, 3);
  assert.equal(uniqueByName(items, 'Río Atrato'), null, 'coincidencia parcial');
  assert.equal(uniqueByName(items, 'Plaza de Mercado'), null, 'coincidencia repetida');
  assert.equal(uniqueByName(items, '  '), null);
});

test('departamento: sale del municipio del nodo o del propio nodo municipio; si no, null', () => {
  const muni = [{ id: 23, node_id: 23, department: { name: 'Chocó' } }];
  const base = dest(null, null).node;
  assert.equal(departmentName({ ...base, municipality: { id: 23, name: 'Nuquí', divipola_code: '27495' } }, muni), 'Chocó');
  assert.equal(departmentName({ ...base, id: 23, node_type: { id: 1, code: 'municipality', name: 'Municipio' } }, muni), 'Chocó');
  assert.equal(departmentName(base, muni), null);
});
