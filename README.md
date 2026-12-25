<div align="center">

# Utilitários BR

**Caixa de ferramentas brasileiras rodando 100% no navegador — suporte ao novo CNPJ alfanumérico, decodificador de chave NF-e (44 dígitos), JSON/XML, valor por extenso em reais e utilitários de texto.**

[![Demo ao vivo](https://img.shields.io/badge/Demo_ao_vivo-GitHub_Pages-059669?style=for-the-badge&logo=githubpages&logoColor=white)](https://gabrielmenezesr.github.io/utilitarios-br/)
[![Licença MIT](https://img.shields.io/badge/Licen%C3%A7a-MIT-0EA5E9?style=for-the-badge)](./LICENSE)
[![Zero Dependências](https://img.shields.io/badge/Depend%C3%AAncias-Zero-10B981?style=for-the-badge)](#arquitetura-e-estrutura)
[![CI](https://github.com/gabrielmenezesr/utilitarios-br/actions/workflows/ci.yml/badge.svg)](https://github.com/gabrielmenezesr/utilitarios-br/actions/workflows/ci.yml)

<br />

**[Acessar aplicação no ar →](https://gabrielmenezesr.github.io/utilitarios-br/)**

</div>

---

## Visão geral

O **Utilitários BR** reúne ferramentas práticas para o dia a dia de desenvolvimento e operações no Brasil, construídas exclusivamente em **HTML5, CSS3 e JavaScript puros** (sem frameworks, sem etapa de build e sem backend).

Toda a lógica de validação, decodificação e formatação fica isolada no módulo UMD `js/utilitarios-engine.js`, testado automaticamente com `node:test` (Node.js 24) no GitHub Actions.

### Privacidade em primeiro lugar

Nenhum dado digitado ou colado sai do seu navegador — não há envio de documentos, chaves fiscais ou trechos de JSON/XML para nenhum servidor externo.

---

## Ferramentas incluídas

| Módulo | O que faz | Destaques |
|---|---|---|
| **1. CPF & CNPJ** | Valida e gera documentos matematicamente válidos para testes de software | Suporte completo ao **CNPJ numérico** e ao **novo CNPJ alfanumérico (IN RFB nº 2.229/2024)** |
| **2. Chave NF-e (44d)** | Decodifica chaves de acesso de NF-e, NFC-e, CT-e e MDF-e | Tabela oficial das 27 UFs IBGE, validação do DV Módulo 11, extração de CNPJ/série/número e gerador de exemplo fictício |
| **3. JSON & XML** | Formata (2 espaços), minifica e valida sintaxe/tags | Contagem de chaves/caracteres e detecção de tags XML não fechadas ou trocadas |
| **4. Moeda & Extenso** | Formata valores em `R$` e escreve o **valor por extenso** completo em português | Concordância gramatical até centenas de bilhões + máscaras rápidas de CEP, telefone BR e slug |
| **5. Texto & Timestamp** | Conta caracteres, palavras, linhas e tempo estimado de leitura | Conversão rápida (`MAIÚSCULAS`, `camelCase`, `snake_case`, `kebab-case`) + conversor Unix s/ms ↔ UTC ↔ Brasília |

---

## Especificações técnicas implementadas

### Novo CNPJ Alfanumérico (RFB — IN nº 2.229/2024)
- **Estrutura:** 12 posições alfanuméricas (`0–9`, `A–Z`) + 2 dígitos verificadores numéricos (`0–9`), formatados como `XX.XXX.XXX/XXXX-XX`.
- **Cálculo dos DVs:** cada caractere das 12 posições iniciais é convertido pela regra oficial `ASCII - 48` (`'0' = 0` até `'9' = 9`, `'A' = 17` até `'Z' = 42`), aplicando pesos Módulo 11 (`[5,4,3,2,9,8,7,6,5,4,3,2]` e `[6,5,4,3,2,9,8,7,6,5,4,3,2]`).
- **Caso oficial coberto nos testes:** `12.ABC.345/01DE-35` (DV esperado `35`).

### Layout da Chave de Acesso SEFAZ (44 dígitos)
| Posições | Campo | Significado |
|---|---|---|
| `01–02` | `cUF` | Código IBGE da UF do emitente |
| `03–06` | `AAMM` | Ano e mês de emissão |
| `07–20` | `CNPJ` | CNPJ do emitente |
| `21–22` | `mod` | Modelo fiscal (`55` NF-e, `65` NFC-e, `57` CT-e, `58` MDF-e, `67` CT-e OS) |
| `23–25` | `serie` | Série do documento |
| `26–34` | `nNF` | Número do documento fiscal |
| `35` | `tpEmis` | Forma de emissão (`1` Normal, contingências) |
| `36–43` | `cNF` | Código numérico da chave |
| `44` | `cDV` | Dígito verificador (Módulo 11, pesos `2..9` da direita para a esquerda) |

---

## Arquitetura e estrutura

```text
utilitarios-br/
├── .github/
│   └── workflows/
│       └── ci.yml                  # Testes automáticos no Node.js 24 (push e PR)
├── css/
│   └── styles.css                  # Design system responsivo com tema escuro/claro
├── js/
│   ├── utilitarios-engine.js       # Motor puro em UMD (navegador + Node)
│   └── app.js                      # Interface interativa, abas acessíveis e cópia rápida
├── tests/
│   └── utilitarios-engine.test.js  # Suíte de testes unitários com node:test
├── .gitattributes                  # Finais de linha padronizados em LF
├── .gitignore
├── .nojekyll                       # Publicação estática direta no GitHub Pages
├── favicon.svg                     # Ícone vetorial
├── index.html                      # Estrutura semântica das 5 ferramentas
├── LICENSE                         # Licença MIT
└── README.md
```

---

## Como rodar localmente

```bash
# Clonar o repositório
git clone https://github.com/gabrielmenezesr/utilitarios-br.git
cd utilitarios-br

# Opção 1: Python
python -m http.server 8080

# Opção 2: Node.js (npx)
npx serve .
```

Abra `http://localhost:8080` no navegador.

### Executar os testes unitários

Requer Node.js 18+ (testado no Node.js 24):

```bash
node --test tests/utilitarios-engine.test.js
```

---

## Roadmap (próximas evoluções)

- [ ] Decodificador de linha digitável de boletos bancários (FEBRABAN — banco, fator de vencimento e valor)
- [ ] Leitor local de arquivo XML de NF-e (extração visual de emitente, destinatário, duplicatas e itens sem upload)
- [ ] Codificador/decodificador Base64 e URL Encode/Decode
- [ ] Gerador de UUID v4 e senhas fortes com entropia local (`crypto.getRandomValues`)
- [ ] Suporte offline como PWA

---

## Aviso

Os geradores de CPF, CNPJ e chave de exemplo produzem **dados fictícios apenas para testes de software e desenvolvimento**.

## Licença

Distribuído sob a licença **MIT**. Consulte [LICENSE](./LICENSE) para mais detalhes.
