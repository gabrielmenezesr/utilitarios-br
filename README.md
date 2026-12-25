# utilitarios-br

[![CI](https://github.com/gabrielmenezesr/utilitarios-br/actions/workflows/ci.yml/badge.svg)](https://github.com/gabrielmenezesr/utilitarios-br/actions/workflows/ci.yml)
![MIT](https://img.shields.io/badge/license-MIT-059669?style=flat-square)
![Client-side](https://img.shields.io/badge/runtime-100%25%20local-0f172a?style=flat-square)

Ferramentas brasileiras para o dia a dia de quem mexe com documentos fiscais, boletos, dados e código — rodando **100% na memória do navegador**, sem backend e sem enviar nada para servidor de terceiros.

> **Abrir no navegador (sem instalar nada):** https://gabrielmenezesr.github.io/utilitarios-br/

## Por que este projeto existe

Sempre que surge a necessidade de conferir uma chave de NF-e, ler um XML rápido, checar o vencimento de um boleto ou formatar um JSON/XML, a busca costuma levar a sites cheios de anúncio que enviam o que você colou para um backend desconhecido.

O `utilitarios-br` resolve isso com HTML, CSS e JavaScript puros, organizados em módulos UMD independentes que também podem ser importados diretamente em scripts Node.js.

---

## O que você consegue fazer nele

### Fiscal & Bancário
- **Boleto Bancário FEBRABAN (47 dígitos):** valida os 3 dígitos verificadores de campo (Módulo 10) e o DV geral do código de barras (Módulo 11), identifica o banco emissor, reconstrói o código de barras de 44 posições e calcula a data de vencimento já respeitando o **reset do fator FEBRABAN de 22/02/2025**.
- **Leitor Local de XML de NF-e:** arraste um `.xml` (ou use o XML fictício incluso) para inspecionar cabeçalho, emitente, destinatário, totais, duplicatas (`<dup>`) e itens (`<det>`) sem fazer upload.
- **Decodificador de Chave NF-e / NFC-e / CT-e (44 dígitos):** separa UF (IBGE), mês/ano, CNPJ do emitente, modelo fiscal, série, número, tipo de emissão e valida o DV Módulo 11.

### Documentos, Valores & Texto BR
- **CPF e CNPJ (numérico + novo alfanumérico):** valida e gera documentos fictícios para QA/testes seguindo a **IN RFB nº 2.229/2024** (incluindo o caso de referência `12.ABC.345/01DE-35`).
- **Moeda BRL e Valor por Extenso:** escreve valores em reais e centavos com concordância gramatical para contratos e recibos, além de máscaras de CEP, telefone brasileiro e gerador de slug.
- **Texto & Timestamp:** contagem de palavras/caracteres/tempo de leitura, conversão de caixa (`camelCase`, `snake_case`, `kebab-case`) e conversão entre Unix (s/ms), ISO UTC e horário de Brasília.

### Dev & Segurança
- **JSON & XML:** indentação, minificação, contagem de chaves e detecção de tags XML não fechadas ou trocadas.
- **Base64 UTF-8 & URL:** codificação e decodificação preservando acentuação do português.
- **UUID v4 & Senhas Fortes:** geração com entropia criptográfica local (`crypto.getRandomValues`) e cálculo da entropia em bits.

---

## Usando os módulos diretamente no Node.js

Cada motor em `js/` é escrito em UMD e não depende de nenhum pacote externo:

```js
const util = require('./js/utilitarios-engine.js');
const boleto = require('./js/boleto-engine.js');
const nfeXml = require('./js/nfe-xml-parser.js');
const devSec = require('./js/dev-security-engine.js');

// Validar o novo CNPJ alfanumérico
console.log(util.validarCNPJ('12.ABC.345/01DE-35'));
// -> { valido: true, tipo: 'alfanumerico', dvEsperado: '35', ... }

// Escrever valor por extenso em reais
console.log(util.valorPorExtensoBRL('25.430,85'));
// -> 'vinte e cinco mil quatrocentos e trinta reais e oitenta e cinco centavos'

// Decodificar uma linha digitável bancária (47 dígitos)
const linhaExemplo = boleto.gerarBoletoExemplo({ banco: '341', valorCentavos: 184590 });
console.log(boleto.decodificarLinhaDigitavel(linhaExemplo).vencimento);
// -> { fator: 1692, dataVigente: '15/01/2027', ciclo: 'pos_2025', ... }

// Ler um XML de NF-e e gerar uma senha criptográfica
const nota = nfeXml.lerXmlNFe(nfeXml.gerarXmlNFeExemplo());
console.log(nota.numero, nota.totais.valorNota, nota.duplicatas.length);
console.log(devSec.gerarSenhaForte({ tamanho: 20 }));
```

---

## Referências técnicas rápidas

<details>
<summary><strong>1. Regra do novo CNPJ alfanumérico (IN RFB nº 2.229/2024)</strong></summary>

- As 12 primeiras posições aceitam `0–9` e `A–Z`; os 2 dígitos verificadores permanecem numéricos (`0–9`).
- Cada caractere é convertido pelo valor `código ASCII - 48` (`'0' = 0` .. `'9' = 9`, `'A' = 17` .. `'Z' = 42`).
- Os pesos Módulo 11 permanecem `[5,4,3,2,9,8,7,6,5,4,3,2]` para o 1º DV e `[6,5,4,3,2,9,8,7,6,5,4,3,2]` para o 2º DV.

</details>

<details>
<summary><strong>2. Linha digitável FEBRABAN (47 dígitos) e o reset de 22/02/2025</strong></summary>

- **Campos 1, 2 e 3:** validados individualmente via Módulo 10.
- **Campo 4 (posição 33):** DV geral do código de barras (44 dígitos), calculado via Módulo 11 (resultados `0`, `10` ou `11` viram `1`).
- **Campo 5:** 4 dígitos do fator de vencimento + 10 dígitos do valor em centavos.
- **Reset FEBRABAN:** após o fator `9999` (`21/02/2025`), a contagem reiniciou em `1000` = `22/02/2025`. O motor calcula automaticamente `22/02/2025 + (fator - 1000) dias` para o ciclo vigente.

</details>

<details>
<summary><strong>3. Posições dos 44 dígitos da Chave de Acesso SEFAZ</strong></summary>

`cUF (2)` · `AAMM (4)` · `CNPJ (14)` · `mod (2)` · `serie (3)` · `nNF (9)` · `tpEmis (1)` · `cNF (8)` · `cDV (1, Módulo 11)`

</details>

---

## Rodar e testar localmente

Sem `npm install` e sem etapa de build:

```bash
git clone https://github.com/gabrielmenezesr/utilitarios-br.git
cd utilitarios-br

# Rodar toda a suíte (15 testes unitários no Node 18+)
node --test tests/*.test.js

# Subir localmente para abrir no navegador
python -m http.server 8080
```

Os geradores de CPF, CNPJ, boleto e XML produzem apenas dados fictícios para testes de software. Projeto open source sob licença [MIT](./LICENSE).
