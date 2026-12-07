import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Test the actual browser parser, without loading the UI or Supabase.
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.match(/function interpretarImportesOCR\(fila,bultos\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(source, 'No se encontró el parser OCR');
const parse = runInNewContext(source + '\ninterpretarImportesOCR');

test('IVA reducido, descuento y dos bultos de 25 kg', () => {
  const p = parse('10,50% 1.000,00 5,00 1.900,00', 2);
  assert.ok(p);
  assert.equal(p.iva, 10.5);
  assert.equal(p.precio, 1000);
  assert.equal(p.descuento, 5);
  assert.equal(p.subtotal, 1900);
  assert.equal((p.subtotal * (1+p.iva/100) / 50).toFixed(4), '41.9900');
});
test('IVA general sin descuento, separadores alternativos', () => {
  const p = parse('21.00% 1,250.00 0.00 2,500.00', 2);
  assert.ok(p);
  assert.equal((p.subtotal * 1.21 / 50).toFixed(4), '60.5000');
});
test('rechaza cantidades incompatibles y subtotal incorrecto', () => {
  assert.equal(parse('21,00% 100,00 0,00 200,00', 1), null);
  assert.equal(parse('21,00% 100,00 0,00 200,05', 2), null);
});
test('rechaza IVA no admitido, descuento total y columnas adicionales', () => {
  assert.equal(parse('12,00% 100,00 0,00 100,00', 1), null);
  assert.equal(parse('21,00% 100,00 100,00 100,00', 1), null);
  assert.equal(parse('21,00% 100,00 0,00 100,00 50,00', 1), null);
});
test('acepta diferencia de un centavo, rechaza tres centavos', () => {
  assert.ok(parse('21,00% 100,00 0,00 100,01', 1));
  assert.equal(parse('21,00% 100,00 0,00 100,03', 1), null);
});
test('documenta que la aritmética sola no identifica el producto', () => {
  const a = parse('21,00% 100,00 0,00 200,00', 2);
  const b = parse('10,50% 150,00 0,00 300,00', 2);
  assert.ok(a && b);
  // Ambas filas son válidas con igual cantidad: la confirmación visual sigue siendo necesaria.
});
