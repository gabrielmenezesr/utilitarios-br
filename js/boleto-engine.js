(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UtilitariosBoleto = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const BANCOS_FEBRABAN = {
    '001': 'Banco do Brasil',
    '004': 'Banco do Nordeste',
    '021': 'Banestes',
    '033': 'Santander',
    '041': 'Banrisul',
    '070': 'BRB — Banco de Brasília',
    '077': 'Banco Inter',
    '084': 'Uniprime',
    '085': 'Ailos',
    '104': 'Caixa Econômica Federal',
    '136': 'Unicred',
    '197': 'Stone Pagamentos',
    '208': 'BTG Pactual',
    '212': 'Banco Original',
    '237': 'Bradesco',
    '260': 'Nubank (Nu Pagamentos)',
    '290': 'PagSeguro / PagBank',
    '318': 'Banco BMG',
    '323': 'Mercado Pago',
    '336': 'C6 Bank',
    '341': 'Itaú Unibanco',
    '380': 'PicPay',
    '403': 'Cora',
    '422': 'Banco Safra',
    '623': 'Banco Pan',
    '633': 'Banco Rendimento',
    '637': 'Banco Sofisa',
    '655': 'Banco Votorantim (BV)',
    '707': 'Banco Daycoval',
    '745': 'Citibank',
    '748': 'Sicredi',
    '756': 'Sicoob',
  };

  function modulo10(digitos) {
    let soma = 0;
    let peso = 2;
    for (let i = digitos.length - 1; i >= 0; i--) {
      let prod = Number(digitos[i]) * peso;
      if (prod > 9) prod = Math.floor(prod / 10) + (prod % 10);
      soma += prod;
      peso = peso === 2 ? 1 : 2;
    }
    const resto = soma % 10;
    return resto === 0 ? 0 : 10 - resto;
  }

  function modulo11Boleto(digitos43) {
    let soma = 0;
    let peso = 2;
    for (let i = digitos43.length - 1; i >= 0; i--) {
      soma += Number(digitos43[i]) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    const calc = 11 - resto;
    // Regra FEBRABAN para títulos bancários: 0, 10 ou 11 resultam em DV = 1
    if (calc === 0 || calc === 10 || calc === 11) return 1;
    return calc;
  }

  function formatarDataUTC(date) {
    const d = String(date.getUTCDate()).padStart(2, '0');
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const y = date.getUTCFullYear();
    return `${d}/${m}/${y}`;
  }

  function calcularVencimentoPorFator(fator) {
    if (fator === 0) {
      return {
        fator: 0,
        semVencimento: true,
        dataVigente: 'Sem vencimento (contra apresentação)',
        dataIsoVigente: null,
        ciclo: 'sem_vencimento',
        dataCicloAnterior: null,
      };
    }

    const msDia = 86400000;
    // Ciclo 1 (legado): 07/10/1997 + fator (até 9999 = 21/02/2025)
    const baseLegada = Date.UTC(1997, 9, 7);
    const dtLegada = new Date(baseLegada + fator * msDia);

    // Ciclo 2 (FEBRABAN vigente desde 22/02/2025): fator reiniciou em 1000 = 22/02/2025
    if (fator >= 1000) {
      const base2025 = Date.UTC(2025, 1, 22);
      const dtVigente = new Date(base2025 + (fator - 1000) * msDia);
      return {
        fator,
        semVencimento: false,
        dataVigente: formatarDataUTC(dtVigente),
        dataIsoVigente: dtVigente.toISOString().slice(0, 10),
        ciclo: 'pos_2025',
        dataCicloAnterior: formatarDataUTC(dtLegada),
      };
    }

    return {
      fator,
      semVencimento: false,
      dataVigente: formatarDataUTC(dtLegada),
      dataIsoVigente: dtLegada.toISOString().slice(0, 10),
      ciclo: 'legado_pre_2025',
      dataCicloAnterior: null,
    };
  }

  function formatarLinhaDigitavel(d47) {
    return `${d47.slice(0, 5)}.${d47.slice(5, 10)} ${d47.slice(10, 15)}.${d47.slice(15, 21)} ${d47.slice(21, 26)}.${d47.slice(26, 32)} ${d47.slice(32, 33)} ${d47.slice(33, 47)}`;
  }

  function decodificarLinhaDigitavel(entrada) {
    const limpa = String(entrada || '').replace(/\D+/g, '');
    if (limpa.length !== 47) {
      throw new RangeError(
        `A linha digitável bancária deve ter 47 dígitos (encontrados ${limpa.length}).`
      );
    }

    const bancoCodigo = limpa.slice(0, 3);
    const moedaCodigo = limpa.slice(3, 4);

    // 3 campos e seus DVs Módulo 10
    const campo1Dados = limpa.slice(0, 9);
    const dv1Informado = Number(limpa.slice(9, 10));
    const dv1Calculado = modulo10(campo1Dados);

    const campo2Dados = limpa.slice(10, 20);
    const dv2Informado = Number(limpa.slice(20, 21));
    const dv2Calculado = modulo10(campo2Dados);

    const campo3Dados = limpa.slice(21, 31);
    const dv3Informado = Number(limpa.slice(31, 32));
    const dv3Calculado = modulo10(campo3Dados);

    // DV Geral (Módulo 11) + Fator + Valor
    const dvGeralInformado = Number(limpa.slice(32, 33));
    const fatorStr = limpa.slice(33, 37);
    const valorCentavos = Number(limpa.slice(37, 47));
    const fator = Number(fatorStr);

    // Reconstrução do código de barras (44 posições)
    const campoLivre = limpa.slice(4, 9) + campo2Dados + campo3Dados;
    const barrasSemDv = bancoCodigo + moedaCodigo + fatorStr + limpa.slice(37, 47) + campoLivre;
    const dvGeralCalculado = modulo11Boleto(barrasSemDv);
    const codigoBarras =
      bancoCodigo + moedaCodigo + String(dvGeralInformado) + fatorStr + limpa.slice(37, 47) + campoLivre;

    const camposValidos = {
      campo1: dv1Informado === dv1Calculado,
      campo2: dv2Informado === dv2Calculado,
      campo3: dv3Informado === dv3Calculado,
      dvGeral: dvGeralInformado === dvGeralCalculado,
    };

    const valido =
      camposValidos.campo1 &&
      camposValidos.campo2 &&
      camposValidos.campo3 &&
      camposValidos.dvGeral;

    const vencimento = calcularVencimentoPorFator(fator);

    return {
      valido,
      linhaLimpa: limpa,
      linhaFormatada: formatarLinhaDigitavel(limpa),
      codigoBarras,
      bancoCodigo,
      bancoNome: BANCOS_FEBRABAN[bancoCodigo] || `Banco código ${bancoCodigo}`,
      moedaCodigo,
      moedaNome: moedaCodigo === '9' ? 'Real (BRL)' : `Moeda código ${moedaCodigo}`,
      valorCentavos,
      valorReais: valorCentavos / 100,
      vencimento,
      campoLivre,
      camposValidos,
      dvEsperado: {
        campo1: dv1Calculado,
        campo2: dv2Calculado,
        campo3: dv3Calculado,
        dvGeral: dvGeralCalculado,
      },
    };
  }

  function gerarBoletoExemplo(opcoes) {
    const banco = (opcoes && opcoes.banco) || '341';
    const moeda = '9';
    const valorCentavos = (opcoes && opcoes.valorCentavos) || 184590; // R$ 1.845,90
    // Data fictícia 15/01/2027 no ciclo FEBRABAN pós-22/02/2025
    const dataAlvo = (opcoes && opcoes.dataIso) || '2027-01-15';
    const [y, m, d] = dataAlvo.split('-').map(Number);
    const base2025 = Date.UTC(2025, 1, 22);
    const fator = Math.round((Date.UTC(y, m - 1, d) - base2025) / 86400000) + 1000;
    const fatorStr = String(fator).padStart(4, '0');
    const valorStr = String(valorCentavos).padStart(10, '0');
    const campoLivre = '1090000123456789000123450'; // 25 dígitos fictícios

    const barrasSemDv = banco + moeda + fatorStr + valorStr + campoLivre;
    const dvGeral = modulo11Boleto(barrasSemDv);

    const c1Base = banco + moeda + campoLivre.slice(0, 5);
    const c1 = c1Base + String(modulo10(c1Base));

    const c2Base = campoLivre.slice(5, 15);
    const c2 = c2Base + String(modulo10(c2Base));

    const c3Base = campoLivre.slice(15, 25);
    const c3 = c3Base + String(modulo10(c3Base));

    const d47 = c1 + c2 + c3 + String(dvGeral) + fatorStr + valorStr;
    return formatarLinhaDigitavel(d47);
  }

  return {
    BANCOS_FEBRABAN,
    modulo10,
    modulo11Boleto,
    calcularVencimentoPorFator,
    decodificarLinhaDigitavel,
    gerarBoletoExemplo,
  };
});
