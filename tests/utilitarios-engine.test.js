'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const u = require('../js/utilitarios-engine.js');

test('CPF: geração e validação aceitam válidos e recusam inválidos/repetidos', () => {
  const cpf = u.gerarCPF(true);
  assert.match(cpf, /^\d{3}\.\d{3}\.\d{3}-\d{2}$/);
  assert.equal(u.validarCPF(cpf).valido, true);

  assert.equal(u.validarCPF('111.111.111-11').valido, false);
  assert.equal(u.validarCPF('123.456.789-00').valido, false);
});

test('CNPJ numérico: valida exemplo fictício e rejeita DV incorreto', () => {
  const ok = u.validarCNPJ('11.222.333/0001-81');
  assert.equal(ok.valido, true);
  assert.equal(ok.tipo, 'numerico');

  const ruim = u.validarCNPJ('11.222.333/0001-82');
  assert.equal(ruim.valido, false);
  assert.equal(ruim.dvEsperado, '81');

  assert.equal(u.validarCNPJ('00.000.000/0000-00').valido, false);
});

test('CNPJ alfanumérico (RFB IN 2.229/2024): valida exemplo oficial 12.ABC.345/01DE-35 e geração', () => {
  const oficial = u.validarCNPJ('12.ABC.345/01DE-35');
  assert.equal(oficial.valido, true);
  assert.equal(oficial.tipo, 'alfanumerico');
  assert.equal(oficial.dvEsperado, '35');

  const errado = u.validarCNPJ('12.ABC.345/01DE-99');
  assert.equal(errado.valido, false);

  const gerado = u.gerarCNPJ({ alfanumerico: true, formatado: true });
  assert.match(gerado, /^[0-9A-Z]{2}\.[0-9A-Z]{3}\.[0-9A-Z]{3}\/[0-9A-Z]{4}-\d{2}$/);
  assert.equal(u.validarCNPJ(gerado).valido, true);
  assert.equal(u.validarCNPJ(gerado).tipo, 'alfanumerico');
});

test('Chave NF-e 44 dígitos: decodifica campos SEFAZ e valida Módulo 11', () => {
  const chave = u.gerarChaveNFeExemplo();
  assert.equal(chave.length, 44);

  const info = u.decodificarChaveNFe(chave);
  assert.equal(info.dvValido, true);
  assert.equal(info.cUF, '31');
  assert.equal(info.ufNome, 'MG — Minas Gerais');
  assert.equal(info.emissaoMesAno, '12/2026');
  assert.equal(info.cnpjEmitente, '11.222.333/0001-81');
  assert.equal(info.cnpjValido, true);
  assert.equal(info.modeloCodigo, '55');
  assert.equal(info.serie, '1');
  assert.equal(info.numeroDocumento, '1234');

  // Altera último dígito -> DV deve falhar
  const ultimo = (Number(chave[43]) + 1) % 10;
  const alterada = chave.slice(0, 43) + String(ultimo);
  assert.equal(u.decodificarChaveNFe(alterada).dvValido, false);
});

test('Formatador JSON e XML formata, minifica e detecta erros', () => {
  const jsonFmt = u.formatarJSON('{"b":2,"a":{"c":3}}', 2);
  assert.equal(jsonFmt.chaves, 3);
  assert.ok(jsonFmt.saida.includes('\n'));

  const jsonMin = u.formatarJSON(jsonFmt.saida, 0);
  assert.equal(jsonMin.saida, '{"b":2,"a":{"c":3}}');

  const xmlFmt = u.formatarXML('<nota><numero>123</numero><valor>450.00</valor></nota>', false);
  assert.equal(
    xmlFmt.saida,
    '<nota>\n  <numero>123</numero>\n  <valor>450.00</valor>\n</nota>'
  );

  assert.throws(() => u.formatarXML('<nota><numero>123</errado></nota>', false));
  assert.throws(() => u.formatarXML('<nota><aberto>', false));
});

test('Valor por extenso em reais (BRL) respeita concordância e casos especiais', () => {
  assert.equal(u.valorPorExtensoBRL(0), 'zero reais');
  assert.equal(u.valorPorExtensoBRL(1), 'um real');
  assert.equal(u.valorPorExtensoBRL(1.01), 'um real e um centavo');
  assert.equal(u.valorPorExtensoBRL('1.250,45'), 'mil duzentos e cinquenta reais e quarenta e cinco centavos');
  assert.equal(u.valorPorExtensoBRL(1000000), 'um milhão de reais');
  assert.equal(u.valorPorExtensoBRL(2000100), 'dois milhões e cem reais');
});

test('Máscaras BR, texto e conversor de timestamp', () => {
  assert.equal(u.formatarCEP('30130000'), '30130-000');
  assert.equal(u.formatarTelefoneBR('31999990000'), '(31) 99999-0000');
  assert.equal(u.gerarSlug('Utilitários BR — Ação Rápida!'), 'utilitarios-br-acao-rapida');

  const analise = u.analisarTexto('Olá Mundo\nSegunda linha');
  assert.equal(analise.palavras, 4);
  assert.equal(analise.linhas, 2);
  assert.equal(analise.camelCase, 'olaMundoSegundaLinha');
  assert.equal(analise.snakeCase, 'ola_mundo_segunda_linha');

  const ts = u.converterTimestamp('2026-12-25T15:00:00Z');
  assert.equal(ts.isoUtc, '2026-12-25T15:00:00.000Z');
  assert.equal(u.converterTimestamp(String(ts.unixSegundos)).isoUtc, '2026-12-25T15:00:00.000Z');
});
