'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const sec = require('../js/dev-security-engine.js');

test('Base64 UTF-8 preserva acentos e rejeita string malformada', () => {
  const original = 'Operação financeira — São Paulo / R$ 1.250,00';
  const encoded = sec.codificarBase64Utf8(original);
  assert.equal(sec.decodificarBase64Utf8(encoded), original);

  assert.throws(() => sec.decodificarBase64Utf8('nao-e-base64!!!'));
});

test('UUID v4 gera identificadores únicos no padrão RFC 4122', () => {
  const a = sec.gerarUuidV4();
  const b = sec.gerarUuidV4();
  assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.notEqual(a, b);
});

test('Gerador de senha forte respeita tamanho, conjuntos e calcula entropia', () => {
  const res = sec.gerarSenhaForte({ tamanho: 24, maiusculas: true, minusculas: true, numeros: true, simbolos: true });
  assert.equal(res.senha.length, 24);
  assert.ok(res.entropiaBits >= 100);
  assert.equal(res.forca, 'Muito forte');
  assert.match(res.senha, /[A-Z]/);
  assert.match(res.senha, /[a-z]/);
  assert.match(res.senha, /[0-9]/);

  assert.throws(() =>
    sec.gerarSenhaForte({ maiusculas: false, minusculas: false, numeros: false, simbolos: false })
  );
});
