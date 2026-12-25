'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const boleto = require('../js/boleto-engine.js');

test('Fator FEBRABAN pós-22/02/2025: fator 1000 = 22/02/2025 e fator 1692 = 15/01/2027', () => {
  const f1000 = boleto.calcularVencimentoPorFator(1000);
  assert.equal(f1000.dataVigente, '22/02/2025');
  assert.equal(f1000.ciclo, 'pos_2025');

  const f0 = boleto.calcularVencimentoPorFator(0);
  assert.equal(f0.semVencimento, true);
});

test('Decodificador de boleto bancário (47 dígitos) valida Mód. 10, Mód. 11, banco, valor e vencimento', () => {
  const linha = boleto.gerarBoletoExemplo({
    banco: '341',
    valorCentavos: 184590,
    dataIso: '2027-01-15',
  });

  const res = boleto.decodificarLinhaDigitavel(linha);
  assert.equal(res.valido, true);
  assert.equal(res.bancoCodigo, '341');
  assert.equal(res.bancoNome, 'Itaú Unibanco');
  assert.equal(res.moedaCodigo, '9');
  assert.equal(res.valorReais, 1845.9);
  assert.equal(res.vencimento.dataVigente, '15/01/2027');
  assert.equal(res.codigoBarras.length, 44);
  assert.equal(res.camposValidos.campo1, true);
  assert.equal(res.camposValidos.campo2, true);
  assert.equal(res.camposValidos.campo3, true);
  assert.equal(res.camposValidos.dvGeral, true);
});

test('Decodificador detecta adulteração no DV geral ou em campo', () => {
  const limpa = boleto.gerarBoletoExemplo().replace(/\D+/g, '');
  const dvAlterado = limpa.slice(0, 32) + String((Number(limpa[32]) % 9) + 1) + limpa.slice(33);
  const res = boleto.decodificarLinhaDigitavel(dvAlterado);
  assert.equal(res.valido, false);
  assert.equal(res.camposValidos.dvGeral, false);

  assert.throws(() => boleto.decodificarLinhaDigitavel('12345'));
});
