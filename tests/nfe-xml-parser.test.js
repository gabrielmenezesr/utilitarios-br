'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const parser = require('../js/nfe-xml-parser.js');

test('Leitor XML de NF-e extrai cabeçalho, emitente, destinatário, totais, duplicatas e itens', () => {
  const xml = parser.gerarXmlNFeExemplo();
  const nota = parser.lerXmlNFe(xml);

  assert.equal(nota.chaveAcesso, '31261211222333000181550010000012341123456785');
  assert.equal(nota.numero, '1234');
  assert.equal(nota.serie, '1');
  assert.equal(nota.modelo, '55');
  assert.equal(nota.emitente.nome, 'EMPRESA EXEMPLO INDUSTRIA LTDA');
  assert.equal(nota.emitente.uf, 'MG');
  assert.equal(nota.destinatario.nome, 'COMERCIAL DESTINO EXEMPLO S/A');
  assert.equal(nota.destinatario.uf, 'SP');
  assert.equal(nota.totais.valorNota, 15600);
  assert.equal(nota.duplicatas.length, 2);
  assert.equal(nota.duplicatas[0].vencimento, '2027-01-25');
  assert.equal(nota.duplicatas[0].valor, 7800);
  assert.equal(nota.itens.length, 2);
  assert.equal(nota.itens[1].codigo, 'SKU-002');
});

test('Leitor XML de NF-e rejeita XML sem infNFe', () => {
  assert.throws(() => parser.lerXmlNFe('<outro><tag>1</tag></outro>'));
});
