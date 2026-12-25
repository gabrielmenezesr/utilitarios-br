(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UtilitariosDevSec = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function getCrypto() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.getRandomValues) {
      return globalThis.crypto;
    }
    if (typeof require === 'function') {
      const nodeCrypto = require('node:crypto');
      return {
        getRandomValues(arr) {
          return nodeCrypto.randomFillSync(arr);
        },
        randomUUID() {
          return nodeCrypto.randomUUID();
        },
      };
    }
    throw new Error('Web Crypto API indisponível neste ambiente.');
  }

  function codificarBase64Utf8(texto) {
    const str = String(texto || '');
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(str, 'utf8').toString('base64');
    }
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function decodificarBase64Utf8(base64) {
    const limpo = String(base64 || '').trim();
    if (!limpo) return '';
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(limpo) || limpo.length % 4 !== 0) {
      throw new SyntaxError('Base64 inválido (caracteres ou tamanho incorreto).');
    }
    if (typeof Buffer !== 'undefined') {
      return Buffer.from(limpo, 'base64').toString('utf8');
    }
    const binary = atob(limpo);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }

  function gerarUuidV4() {
    const c = getCrypto();
    if (typeof c.randomUUID === 'function') {
      return c.randomUUID();
    }
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function randomIntSecure(maxExclusive) {
    const c = getCrypto();
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buf = new Uint32Array(1);
    let val;
    do {
      c.getRandomValues(buf);
      val = buf[0];
    } while (val >= limit);
    return val % maxExclusive;
  }

  function gerarSenhaForte(opcoes) {
    const opts = opcoes || {};
    const tamanho = Math.max(8, Math.min(64, Number(opts.tamanho) || 20));
    const conjuntos = [];
    if (opts.maiusculas !== false) conjuntos.push('ABCDEFGHJKLMNPQRSTUVWXYZ');
    if (opts.minusculas !== false) conjuntos.push('abcdefghijkmnopqrstuvwxyz');
    if (opts.numeros !== false) conjuntos.push('23456789');
    if (opts.simbolos !== false) conjuntos.push('!@#$%&*_-+=?');

    if (conjuntos.length === 0) {
      throw new RangeError('Selecione ao menos um conjunto de caracteres.');
    }

    const pool = conjuntos.join('');
    const chars = [];
    // Garante pelo menos 1 caractere de cada conjunto selecionado
    for (let i = 0; i < conjuntos.length && chars.length < tamanho; i++) {
      const set = conjuntos[i];
      chars.push(set[randomIntSecure(set.length)]);
    }
    while (chars.length < tamanho) {
      chars.push(pool[randomIntSecure(pool.length)]);
    }

    // Embaralhamento Fisher-Yates com entropia criptográfica
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomIntSecure(i + 1);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }

    const senha = chars.join('');
    const entropiaBits = Math.round(tamanho * Math.log2(pool.length));
    const forca =
      entropiaBits >= 100 ? 'Muito forte' : entropiaBits >= 72 ? 'Forte' : entropiaBits >= 50 ? 'Moderada' : 'Fraca';

    return {
      senha,
      tamanho,
      entropiaBits,
      forca,
    };
  }

  return {
    codificarBase64Utf8,
    decodificarBase64Utf8,
    gerarUuidV4,
    gerarSenhaForte,
  };
});
