(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.UtilitariosBR = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const UFS_IBGE = {
    '11': 'RO — Rondônia',
    '12': 'AC — Acre',
    '13': 'AM — Amazonas',
    '14': 'RR — Roraima',
    '15': 'PA — Pará',
    '16': 'AP — Amapá',
    '17': 'TO — Tocantins',
    '21': 'MA — Maranhão',
    '22': 'PI — Piauí',
    '23': 'CE — Ceará',
    '24': 'RN — Rio Grande do Norte',
    '25': 'PB — Paraíba',
    '26': 'PE — Pernambuco',
    '27': 'AL — Alagoas',
    '28': 'SE — Sergipe',
    '29': 'BA — Bahia',
    '31': 'MG — Minas Gerais',
    '32': 'ES — Espírito Santo',
    '33': 'RJ — Rio de Janeiro',
    '35': 'SP — São Paulo',
    '41': 'PR — Paraná',
    '42': 'SC — Santa Catarina',
    '43': 'RS — Rio Grande do Sul',
    '50': 'MS — Mato Grosso do Sul',
    '51': 'MT — Mato Grosso',
    '52': 'GO — Goiás',
    '53': 'DF — Distrito Federal',
  };

  const MODELOS_FISCAIS = {
    '55': 'NF-e (Nota Fiscal Eletrônica)',
    '57': 'CT-e (Conhecimento de Transporte Eletrônico)',
    '58': 'MDF-e (Manifesto Eletrônico de Documentos Fiscais)',
    '65': 'NFC-e (Nota Fiscal de Consumidor Eletrônica)',
    '67': 'CT-e OS (Outros Serviços)',
  };

  const TIPOS_EMISSAO = {
    '1': 'Normal',
    '2': 'Contingência FS-IA',
    '3': 'Regime Especial NFF',
    '4': 'Contingência EPEC',
    '5': 'Contingência FS-DA',
    '6': 'Contingência SVC-AN',
    '7': 'Contingência SVC-RS',
    '9': 'Contingência Off-line NFC-e',
  };

  // ==================== 1. CPF ====================
  function limparDigitos(valor) {
    return String(valor || '').replace(/\D+/g, '');
  }

  function formatarCPF(valor) {
    const d = limparDigitos(valor).slice(0, 11);
    if (d.length !== 11) return d;
    return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
  }

  function calcularDvCPF(noveDigitos) {
    const calc = (base) => {
      let soma = 0;
      const pesoInicial = base.length + 1;
      for (let i = 0; i < base.length; i++) {
        soma += Number(base[i]) * (pesoInicial - i);
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };
    const dv1 = calc(noveDigitos);
    const dv2 = calc(noveDigitos + String(dv1));
    return `${dv1}${dv2}`;
  }

  function validarCPF(valor) {
    const limpo = limparDigitos(valor);
    if (limpo.length !== 11 || /^(\d)\1{10}$/.test(limpo)) {
      return {
        valido: false,
        limpo,
        formatado: formatarCPF(limpo),
        motivo: limpo.length !== 11 ? 'CPF deve conter 11 dígitos.' : 'Sequência repetida inválida.',
      };
    }
    const dvEsperado = calcularDvCPF(limpo.slice(0, 9));
    const valido = limpo.slice(9) === dvEsperado;
    return {
      valido,
      limpo,
      formatado: formatarCPF(limpo),
      dvEsperado,
      motivo: valido ? 'CPF válido.' : `Dígito verificador incorreto (esperado ${dvEsperado}).`,
    };
  }

  function gerarCPF(formatado) {
    let base = '';
    do {
      base = '';
      for (let i = 0; i < 9; i++) {
        base += String(Math.floor(Math.random() * 10));
      }
    } while (/^(\d)\1{8}$/.test(base));
    const completo = base + calcularDvCPF(base);
    return formatado === false ? completo : formatarCPF(completo);
  }

  // ==================== 2. CNPJ (Numérico e Alfanumérico RFB) ====================
  function limparCNPJ(valor) {
    return String(valor || '')
      .toUpperCase()
      .replace(/[^0-9A-Z]/g, '');
  }

  function formatarCNPJ(valor) {
    const c = limparCNPJ(valor).slice(0, 14);
    if (c.length !== 14) return c;
    return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12, 14)}`;
  }

  function calcularDvCNPJ(dozeChars) {
    const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    const calc = (str, pesos) => {
      let soma = 0;
      for (let i = 0; i < pesos.length; i++) {
        // Regra oficial RFB (IN 2.229/2024): valor do caractere = código ASCII - 48
        soma += (str.charCodeAt(i) - 48) * pesos[i];
      }
      const resto = soma % 11;
      return resto < 2 ? 0 : 11 - resto;
    };

    const dv1 = calc(dozeChars, pesos1);
    const dv2 = calc(dozeChars + String(dv1), pesos2);
    return `${dv1}${dv2}`;
  }

  function validarCNPJ(valor) {
    const limpo = limparCNPJ(valor);
    if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(limpo)) {
      return {
        valido: false,
        tipo: 'desconhecido',
        limpo,
        formatado: formatarCNPJ(limpo),
        motivo: 'CNPJ deve ter 12 posições alfanuméricas (0-9/A-Z) seguidas de 2 dígitos verificadores numéricos.',
      };
    }

    const tipo = /[A-Z]/.test(limpo) ? 'alfanumerico' : 'numerico';
    if (/^(\d)\1{13}$/.test(limpo) || limpo === '00000000000000') {
      return {
        valido: false,
        tipo,
        limpo,
        formatado: formatarCNPJ(limpo),
        motivo: 'Sequência repetida inválida.',
      };
    }

    const dvEsperado = calcularDvCNPJ(limpo.slice(0, 12));
    const valido = limpo.slice(12) === dvEsperado;
    return {
      valido,
      tipo,
      limpo,
      formatado: formatarCNPJ(limpo),
      dvEsperado,
      motivo: valido
        ? `CNPJ ${tipo === 'alfanumerico' ? 'alfanumérico' : 'numérico'} válido.`
        : `Dígito verificador incorreto (esperado ${dvEsperado}).`,
    };
  }

  function gerarCNPJ(opcoes) {
    const alfanumerico = Boolean(opcoes && opcoes.alfanumerico);
    const formatado = opcoes && opcoes.formatado === false ? false : true;
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const alfaNum = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';

    let base = '';
    if (alfanumerico) {
      // Garante ao menos 2 letras na raiz para evidenciar o formato alfanumérico
      const arr = [];
      for (let i = 0; i < 8; i++) {
        arr.push(alfaNum[Math.floor(Math.random() * alfaNum.length)]);
      }
      arr[2] = letras[Math.floor(Math.random() * letras.length)];
      arr[5] = letras[Math.floor(Math.random() * letras.length)];
      const ordem = '0001';
      base = arr.join('') + ordem;
    } else {
      do {
        base = '';
        for (let i = 0; i < 8; i++) {
          base += String(Math.floor(Math.random() * 10));
        }
        base += '0001';
      } while (/^(\d)\1{11}$/.test(base));
    }

    const completo = base + calcularDvCNPJ(base);
    return formatado ? formatarCNPJ(completo) : completo;
  }

  // ==================== 3. Decodificador de Chave NF-e (44 dígitos) ====================
  function calcularDvChaveNFe(chave43) {
    let soma = 0;
    let peso = 2;
    for (let i = chave43.length - 1; i >= 0; i--) {
      soma += Number(chave43[i]) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    return resto === 0 || resto === 1 ? 0 : 11 - resto;
  }

  function formatarChaveNFe(chave) {
    const d = limparDigitos(chave);
    return d.replace(/(\d{4})(?=\d)/g, '$1 ');
  }

  function decodificarChaveNFe(chave) {
    const limpa = limparDigitos(chave);
    if (limpa.length !== 44) {
      throw new RangeError(`A chave deve conter exatamente 44 dígitos numéricos (encontrados ${limpa.length}).`);
    }

    const cUF = limpa.slice(0, 2);
    const aa = limpa.slice(2, 4);
    const mm = limpa.slice(4, 6);
    const cnpjRaw = limpa.slice(6, 20);
    const modelo = limpa.slice(20, 22);
    const serie = limpa.slice(22, 25);
    const numero = limpa.slice(25, 34);
    const tpEmis = limpa.slice(34, 35);
    const cNF = limpa.slice(35, 43);
    const cDVInformado = Number(limpa.slice(43, 44));
    const cDVCalculado = calcularDvChaveNFe(limpa.slice(0, 43));

    const mesNum = Number(mm);
    const cnpjInfo = validarCNPJ(cnpjRaw);

    return {
      chaveLimpa: limpa,
      chaveFormatada: formatarChaveNFe(limpa),
      dvValido: cDVInformado === cDVCalculado,
      cDVInformado,
      cDVCalculado,
      cUF,
      ufNome: UFS_IBGE[cUF] || `Código desconhecido (${cUF})`,
      emissaoMesAno: mesNum >= 1 && mesNum <= 12 ? `${mm}/20${aa}` : `Inválido (${mm}/${aa})`,
      cnpjEmitente: cnpjInfo.formatado,
      cnpjValido: cnpjInfo.valido,
      modeloCodigo: modelo,
      modeloNome: MODELOS_FISCAIS[modelo] || `Modelo ${modelo}`,
      serie: String(Number(serie)),
      serieBruta: serie,
      numeroDocumento: String(Number(numero)),
      numeroBruto: numero,
      tipoEmissaoCodigo: tpEmis,
      tipoEmissaoNome: TIPOS_EMISSAO[tpEmis] || `Tipo ${tpEmis}`,
      codigoNumerico: cNF,
    };
  }

  function gerarChaveNFeExemplo() {
    // 100% fictícia: MG (31), 12/2026 (2612), CNPJ fictício 11.222.333/0001-81, NF-e 55, série 001, nº 1234
    const base43 = '31' + '2612' + '11222333000181' + '55' + '001' + '000001234' + '1' + '12345678';
    return base43 + String(calcularDvChaveNFe(base43));
  }

  // ==================== 4. Formatador JSON e XML ====================
  function contarChavesJSON(valor) {
    if (Array.isArray(valor)) {
      return valor.reduce((acc, item) => acc + contarChavesJSON(item), 0);
    }
    if (valor && typeof valor === 'object') {
      return Object.keys(valor).reduce((acc, key) => acc + 1 + contarChavesJSON(valor[key]), 0);
    }
    return 0;
  }

  function formatarJSON(texto, espacos) {
    const parsed = JSON.parse(String(texto || ''));
    const indent = espacos === 0 ? 0 : Number(espacos) || 2;
    const saida = indent === 0 ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
    return {
      saida,
      chaves: contarChavesJSON(parsed),
      caracteres: saida.length,
    };
  }

  function formatarXML(texto, minificar) {
    const bruto = String(texto || '').trim();
    if (!bruto) {
      throw new SyntaxError('Informe um conteúdo XML para formatar.');
    }

    const tokens = bruto.replace(/>\s+</g, '><').match(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[[\s\S]*?\]\]>|<[^>]+>|[^<]+/g);
    if (!tokens || tokens.length === 0) {
      throw new SyntaxError('XML inválido.');
    }

    const pilha = [];
    const linhas = [];
    let nivel = 0;

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i].trim();
      if (!tok) continue;

      if (/^<\?/.test(tok) || /^<!--/.test(tok) || /^<!\[CDATA\[/.test(tok) || /^<!DOCTYPE/i.test(tok)) {
        linhas.push(minificar ? tok : `${'  '.repeat(nivel)}${tok}`);
        continue;
      }

      const closeMatch = /^<\/([^\s>]+)\s*>$/.exec(tok);
      if (closeMatch) {
        const tag = closeMatch[1];
        const esperada = pilha.pop();
        if (esperada !== tag) {
          throw new SyntaxError(
            esperada
              ? `Tag de fechamento inesperada </${tag}> (esperava </${esperada}>).`
              : `Tag de fechamento </${tag}> sem abertura correspondente.`
          );
        }
        nivel = Math.max(0, nivel - 1);
        linhas.push(minificar ? tok : `${'  '.repeat(nivel)}${tok}`);
        continue;
      }

      const selfCloseMatch = /^<([^\s/>]+)[\s\S]*\/>$/.exec(tok);
      if (selfCloseMatch) {
        linhas.push(minificar ? tok : `${'  '.repeat(nivel)}${tok}`);
        continue;
      }

      const openMatch = /^<([^\s/>]+)[^>]*>$/.exec(tok);
      if (openMatch) {
        const tag = openMatch[1];
        const prox = tokens[i + 1] ? tokens[i + 1].trim() : '';
        const prox2 = tokens[i + 2] ? tokens[i + 2].trim() : '';

        // Compacta <tag>texto</tag> na mesma linha quando for conteúdo simples
        if (prox && !prox.startsWith('<') && prox2 === `</${tag}>`) {
          const combinado = `${tok}${prox}${prox2}`;
          linhas.push(minificar ? combinado : `${'  '.repeat(nivel)}${combinado}`);
          i += 2;
          continue;
        }

        linhas.push(minificar ? tok : `${'  '.repeat(nivel)}${tok}`);
        pilha.push(tag);
        nivel += 1;
        continue;
      }

      // Texto livre
      linhas.push(minificar ? tok : `${'  '.repeat(nivel)}${tok}`);
    }

    if (pilha.length > 0) {
      throw new SyntaxError(`Tag XML não fechada: <${pilha[pilha.length - 1]}>.`);
    }

    const saida = minificar ? linhas.join('') : linhas.join('\n');
    return {
      saida,
      caracteres: saida.length,
    };
  }

  // ==================== 5. Moeda BRL, Extenso e Máscaras BR ====================
  function parseMoedaBRL(texto) {
    if (typeof texto === 'number') {
      if (!Number.isFinite(texto)) throw new RangeError('Valor numérico inválido.');
      return texto;
    }
    const limpo = String(texto || '')
      .replace(/R\$/gi, '')
      .replace(/\s+/g, '')
      .trim();
    if (!limpo) return 0;

    let normalizado;
    if (limpo.includes(',')) {
      normalizado = limpo.replace(/\./g, '').replace(',', '.');
    } else {
      normalizado = limpo;
    }

    const num = Number(normalizado);
    if (!Number.isFinite(num)) {
      throw new RangeError('Formato monetário inválido.');
    }
    return num;
  }

  function formatarMoedaBRL(valor) {
    const num = parseMoedaBRL(valor);
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  }

  const UNIDADES = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const DEZ_A_DEZENOVE = [
    'dez',
    'onze',
    'doze',
    'treze',
    'quatorze',
    'quinze',
    'dezesseis',
    'dezessete',
    'dezoito',
    'dezenove',
  ];
  const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const CENTENAS = [
    '',
    'cento',
    'duzentos',
    'trezentos',
    'quatrocentos',
    'quinhentos',
    'seiscentos',
    'setecentos',
    'oitocentos',
    'novecentos',
  ];

  function trioPorExtenso(n) {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const resto = n % 100;
    const partes = [];
    if (c > 0) partes.push(CENTENAS[c]);
    if (resto >= 10 && resto <= 19) {
      partes.push(DEZ_A_DEZENOVE[resto - 10]);
    } else {
      const d = Math.floor(resto / 10);
      const u = resto % 10;
      if (d > 0) partes.push(DEZENAS[d]);
      if (u > 0) partes.push(UNIDADES[u]);
    }
    return partes.join(' e ');
  }

  function inteiroPorExtenso(num) {
    if (num === 0) return 'zero';

    const escalas = [
      { singular: '', plural: '' },
      { singular: 'mil', plural: 'mil' },
      { singular: 'milhão', plural: 'milhões' },
      { singular: 'bilhão', plural: 'bilhões' },
    ];

    const grupos = [];
    let restante = num;
    let idx = 0;
    while (restante > 0) {
      grupos.push({ valor: restante % 1000, escala: idx });
      restante = Math.floor(restante / 1000);
      idx += 1;
    }

    const naoZeros = grupos.filter((g) => g.valor > 0).reverse();
    const trechos = naoZeros.map((g) => {
      const esc = escalas[g.escala];
      if (g.escala === 1 && g.valor === 1) return 'mil';
      const texto = trioPorExtenso(g.valor);
      if (!esc.singular) return texto;
      return `${texto} ${g.valor === 1 ? esc.singular : esc.plural}`;
    });

    if (trechos.length === 1) return trechos[0];

    let resultado = trechos[0];
    for (let i = 1; i < trechos.length; i++) {
      const grupoAtual = naoZeros[i];
      const ehUltimo = i === trechos.length - 1;
      const usaE =
        ehUltimo &&
        (grupoAtual.valor < 100 || (grupoAtual.valor % 100 === 0 && grupoAtual.valor < 1000));
      resultado += (usaE ? ' e ' : ' ') + trechos[i];
    }
    return resultado;
  }

  function valorPorExtensoBRL(valor) {
    const num = parseMoedaBRL(valor);
    if (num < 0 || num > 999999999999.99) {
      throw new RangeError('Informe um valor entre R$ 0,00 e R$ 999.999.999.999,99.');
    }

    const totalCentavos = Math.round(num * 100);
    if (totalCentavos === 0) return 'zero reais';

    const reais = Math.floor(totalCentavos / 100);
    const centavos = totalCentavos % 100;
    const partes = [];

    if (reais > 0) {
      const textoReais = inteiroPorExtenso(reais);
      const precisaDe = reais >= 1000000 && reais % 1000000 === 0;
      const unidade = reais === 1 ? 'real' : precisaDe ? 'de reais' : 'reais';
      partes.push(`${textoReais} ${unidade}`);
    }

    if (centavos > 0) {
      const textoCent = inteiroPorExtenso(centavos);
      partes.push(`${textoCent} ${centavos === 1 ? 'centavo' : 'centavos'}`);
    }

    return partes.join(' e ');
  }

  function formatarCEP(valor) {
    const d = limparDigitos(valor).slice(0, 8);
    return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }

  function formatarTelefoneBR(valor) {
    const d = limparDigitos(valor).slice(0, 11);
    if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
    if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return d;
  }

  function removerAcentos(texto) {
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function gerarSlug(texto) {
    return removerAcentos(texto)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // ==================== 6. Texto & Timestamp ====================
  function analisarTexto(texto) {
    const str = String(texto || '');
    const trimmed = str.trim();
    const palavras = trimmed ? trimmed.split(/\s+/) : [];
    const linhas = str ? str.split(/\r?\n/).length : 0;
    const paragrafos = trimmed ? trimmed.split(/\r?\n\s*\r?\n/).filter((p) => p.trim()).length : 0;

    const basePalavras = removerAcentos(trimmed)
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    const camel = basePalavras
      .map((w, idx) =>
        idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      )
      .join('');

    return {
      caracteres: str.length,
      caracteresSemEspaco: str.replace(/\s+/g, '').length,
      palavras: palavras.length,
      linhas,
      paragrafos,
      leituraSegundos: Math.ceil((palavras.length / 200) * 60),
      maiusculas: str.toUpperCase(),
      minusculas: str.toLowerCase(),
      titulo: str.replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
      camelCase: camel,
      snakeCase: basePalavras.map((w) => w.toLowerCase()).join('_'),
      kebabCase: gerarSlug(str),
    };
  }

  function converterTimestamp(entrada) {
    const raw = String(entrada || '').trim();
    if (!raw) throw new RangeError('Informe um timestamp Unix ou data ISO.');

    let dt;
    if (/^-?\d+$/.test(raw)) {
      const n = Number(raw);
      // 11 dígitos ou mais -> milissegundos; até 10 dígitos -> segundos
      dt = new Date(Math.abs(n) >= 1e11 ? n : n * 1000);
    } else {
      dt = new Date(raw);
    }

    if (Number.isNaN(dt.getTime())) {
      throw new RangeError('Timestamp ou data inválida.');
    }

    const brasilia = new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(dt);

    return {
      unixSegundos: Math.floor(dt.getTime() / 1000),
      unixMilissegundos: dt.getTime(),
      isoUtc: dt.toISOString(),
      brasilia,
    };
  }

  return {
    UFS_IBGE,
    formatarCPF,
    validarCPF,
    gerarCPF,
    formatarCNPJ,
    validarCNPJ,
    gerarCNPJ,
    formatarChaveNFe,
    decodificarChaveNFe,
    gerarChaveNFeExemplo,
    formatarJSON,
    formatarXML,
    parseMoedaBRL,
    formatarMoedaBRL,
    valorPorExtensoBRL,
    formatarCEP,
    formatarTelefoneBR,
    removerAcentos,
    gerarSlug,
    analisarTexto,
    converterTimestamp,
  };
});
