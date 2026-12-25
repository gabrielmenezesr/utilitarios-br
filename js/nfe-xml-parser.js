(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UtilitariosNFeXML = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function decodeXmlEntities(str) {
    return String(str || '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'");
  }

  function extractBlock(xml, tagName) {
    const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</${tagName}>`, 'i');
    const match = re.exec(xml);
    return match ? match[1] : '';
  }

  function extractAllBlocks(xml, tagName) {
    const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</${tagName}>`, 'gi');
    const out = [];
    let match;
    while ((match = re.exec(xml)) !== null) {
      out.push(match[1]);
    }
    return out;
  }

  function extractTag(block, tagName) {
    if (!block) return '';
    const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([^<]*)</${tagName}>`, 'i');
    const match = re.exec(block);
    return match ? decodeXmlEntities(match[1].trim()) : '';
  }

  function parseNumber(val) {
    const n = Number(String(val || '').replace(',', '.'));
    return Number.isFinite(n) ? n : 0;
  }

  function lerXmlNFe(xmlTexto) {
    const bruto = String(xmlTexto || '').trim();
    if (!bruto || !/<infNFe\b/i.test(bruto)) {
      throw new SyntaxError('XML não reconhecido como NF-e (bloco <infNFe> não encontrado).');
    }

    const idMatch = /<infNFe[^>]*\bId=["']NFe(\d{44})["']/i.exec(bruto);
    const protChave = extractTag(extractBlock(bruto, 'infProt'), 'chNFe');
    const chaveAcesso = (idMatch && idMatch[1]) || protChave || '';

    const ide = extractBlock(bruto, 'ide');
    const emit = extractBlock(bruto, 'emit');
    const dest = extractBlock(bruto, 'dest');
    const icmsTot = extractBlock(bruto, 'ICMSTot');
    const cobr = extractBlock(bruto, 'cobr');
    const dets = extractAllBlocks(bruto, 'det');

    const duplicatas = extractAllBlocks(cobr, 'dup').map((dup) => ({
      numero: extractTag(dup, 'nDup') || '—',
      vencimento: extractTag(dup, 'dVenc') || '',
      valor: parseNumber(extractTag(dup, 'vDup')),
    }));

    const itens = dets.map((det, idx) => {
      const prod = extractBlock(det, 'prod');
      return {
        ordem: idx + 1,
        codigo: extractTag(prod, 'cProd'),
        descricao: extractTag(prod, 'xProd'),
        ncm: extractTag(prod, 'NCM'),
        cfop: extractTag(prod, 'CFOP'),
        unidade: extractTag(prod, 'uCom'),
        quantidade: parseNumber(extractTag(prod, 'qCom')),
        valorUnitario: parseNumber(extractTag(prod, 'vUnCom')),
        valorTotal: parseNumber(extractTag(prod, 'vProd')),
      };
    });

    return {
      chaveAcesso,
      numero: extractTag(ide, 'nNF'),
      serie: extractTag(ide, 'serie'),
      modelo: extractTag(ide, 'mod'),
      naturezaOperacao: extractTag(ide, 'natOp'),
      dataEmissao: extractTag(ide, 'dhEmi') || extractTag(ide, 'dEmi'),
      emitente: {
        nome: extractTag(emit, 'xNome'),
        fantasia: extractTag(emit, 'xFant'),
        documento: extractTag(emit, 'CNPJ') || extractTag(emit, 'CPF'),
        uf: extractTag(extractBlock(emit, 'enderEmit'), 'UF'),
        municipio: extractTag(extractBlock(emit, 'enderEmit'), 'xMun'),
      },
      destinatario: {
        nome: extractTag(dest, 'xNome'),
        documento: extractTag(dest, 'CNPJ') || extractTag(dest, 'CPF'),
        uf: extractTag(extractBlock(dest, 'enderDest'), 'UF'),
        municipio: extractTag(extractBlock(dest, 'enderDest'), 'xMun'),
      },
      totais: {
        valorProdutos: parseNumber(extractTag(icmsTot, 'vProd')),
        valorFrete: parseNumber(extractTag(icmsTot, 'vFrete')),
        valorDesconto: parseNumber(extractTag(icmsTot, 'vDesc')),
        valorNota: parseNumber(extractTag(icmsTot, 'vNF')),
      },
      duplicatas,
      itens,
    };
  }

  function gerarXmlNFeExemplo() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe31261211222333000181550010000012341123456785" versao="4.00">
      <ide>
        <cUF>31</cUF>
        <natOp>VENDA DE MERCADORIA</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>1234</nNF>
        <dhEmi>2026-12-25T10:30:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>11222333000181</CNPJ>
        <xNome>EMPRESA EXEMPLO INDUSTRIA LTDA</xNome>
        <xFant>EXEMPLO INDUSTRIA</xFant>
        <enderEmit>
          <xMun>BELO HORIZONTE</xMun>
          <UF>MG</UF>
        </enderEmit>
      </emit>
      <dest>
        <CNPJ>22333444000181</CNPJ>
        <xNome>COMERCIAL DESTINO EXEMPLO S/A</xNome>
        <enderDest>
          <xMun>SAO PAULO</xMun>
          <UF>SP</UF>
        </enderDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>SKU-001</cProd>
          <xProd>COMPONENTE INDUSTRIAL MODELO A</xProd>
          <NCM>84818099</NCM>
          <CFOP>6101</CFOP>
          <uCom>UN</uCom>
          <qCom>10.0000</qCom>
          <vUnCom>1250.00</vUnCom>
          <vProd>12500.00</vProd>
        </prod>
      </det>
      <det nItem="2">
        <prod>
          <cProd>SKU-002</cProd>
          <xProd>CONJUNTO DE FIXACAO PADRAO B</xProd>
          <NCM>73181500</NCM>
          <CFOP>6101</CFOP>
          <uCom>CX</uCom>
          <qCom>5.0000</qCom>
          <vUnCom>600.00</vUnCom>
          <vProd>3000.00</vProd>
        </prod>
      </det>
      <total>
        <ICMSTot>
          <vProd>15500.00</vProd>
          <vFrete>250.00</vFrete>
          <vDesc>150.00</vDesc>
          <vNF>15600.00</vNF>
        </ICMSTot>
      </total>
      <cobr>
        <dup>
          <nDup>001</nDup>
          <dVenc>2027-01-25</dVenc>
          <vDup>7800.00</vDup>
        </dup>
        <dup>
          <nDup>002</nDup>
          <dVenc>2027-02-24</dVenc>
          <vDup>7800.00</vDup>
        </dup>
      </cobr>
    </infNFe>
  </NFe>
</nfeProc>`;
  }

  return {
    lerXmlNFe,
    gerarXmlNFeExemplo,
  };
});
