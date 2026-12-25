(function () {
  'use strict';

  const u = window.UtilitariosBR;
  const boleto = window.UtilitariosBoleto;
  const nfeXml = window.UtilitariosNFeXML;
  const devSec = window.UtilitariosDevSec;
  const STORAGE_THEME = 'utilitarios_br_theme';

  function $(id) {
    return document.getElementById(id);
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = $('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2400);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copiado para a área de transferência!');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Copiado para a área de transferência!');
    }
  }

  // Tema
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    const preferred =
      saved === 'light' || saved === 'dark'
        ? saved
        : window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark';
    applyTheme(preferred);

    $('btn-theme').addEventListener('click', () => {
      const next = (document.documentElement.getAttribute('data-theme') || 'dark') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem(STORAGE_THEME, next);
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    setText('theme-label', theme === 'dark' ? 'Tema claro' : 'Tema escuro');
  }

  // Abas com teclado
  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('.tab'));
    const panels = Array.from(document.querySelectorAll('.panel'));

    function activate(name) {
      tabs.forEach((btn) => {
        const active = btn.dataset.tab === name;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
        btn.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== `panel-${name}`;
      });
    }

    tabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => activate(btn.dataset.tab));
      btn.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          next.focus();
          activate(next.dataset.tab);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          prev.focus();
          activate(prev.dataset.tab);
        }
      });
    });
  }

  // 1. CPF & CNPJ
  function updateDocValidation() {
    const raw = $('doc-input').value.trim();
    const box = $('doc-result');
    box.textContent = '';
    box.className = 'status-box';

    if (!raw) {
      const p = document.createElement('span');
      p.className = 'muted';
      p.textContent = 'Digite um CPF (11 dígitos) ou CNPJ (14 caracteres numéricos ou alfanuméricos).';
      box.appendChild(p);
      return;
    }

    const limpoAlfa = raw.toUpperCase().replace(/[^0-9A-Z]/g, '');
    const ehCpf = /^\d{11}$/.test(limpoAlfa);
    const res = ehCpf ? u.validarCPF(raw) : u.validarCNPJ(raw);

    box.classList.add(res.valido ? 'is-ok' : 'is-err');

    const title = document.createElement('strong');
    title.textContent = res.valido ? `Válido — ${res.formatado}` : 'Documento inválido';
    const detail = document.createElement('span');
    detail.className = 'muted';
    detail.textContent = res.motivo;
    box.append(title, detail);
  }

  function refreshGenerators() {
    setText('gen-cpf-val', u.gerarCPF(true));
    setText('gen-cnpj-num-val', u.gerarCNPJ({ alfanumerico: false, formatado: true }));
    setText('gen-cnpj-alfa-val', u.gerarCNPJ({ alfanumerico: true, formatado: true }));
  }

  // 2. Chave NF-e
  function updateNFe() {
    const raw = $('nfe-input').value.trim();
    const grid = $('nfe-grid');
    grid.textContent = '';
    setText('err-nfe', '');

    if (!raw) return;

    try {
      const info = u.decodificarChaveNFe(raw);
      const cards = [
        ['Dígito Verificador (Mód. 11)', info.dvValido ? `Válido (DV ${info.cDVInformado})` : `Inválido (esperado ${info.cDVCalculado})`, info.dvValido ? 'kpi-ok' : 'kpi-err'],
        ['UF de Emissão', `${info.ufNome} (cUF ${info.cUF})`, ''],
        ['Mês / Ano', info.emissaoMesAno, ''],
        ['CNPJ do Emitente', `${info.cnpjEmitente} (${info.cnpjValido ? 'DV ok' : 'DV inválido'})`, info.cnpjValido ? 'kpi-ok' : 'kpi-err'],
        ['Modelo Fiscal', `${info.modeloCodigo} — ${info.modeloNome}`, ''],
        ['Série / Número', `Série ${info.serie} · Nº ${info.numeroDocumento}`, ''],
        ['Tipo de Emissão', `${info.tipoEmissaoCodigo} — ${info.tipoEmissaoNome}`, ''],
        ['Código Numérico (cNF)', info.codigoNumerico, ''],
        ['Chave Formatada', info.chaveFormatada, ''],
      ];

      cards.forEach(([label, value, extraCls]) => {
        const div = document.createElement('div');
        div.className = `kpi ${extraCls}`.trim();
        const sp = document.createElement('span');
        sp.className = 'kpi-label';
        sp.textContent = label;
        const st = document.createElement('strong');
        st.className = 'kpi-value';
        st.textContent = value;
        div.append(sp, st);
        grid.appendChild(div);
      });
    } catch (err) {
      setText('err-nfe', err.message);
    }
  }

  // 3. JSON & XML
  let codeMode = 'json';
  const SAMPLE_JSON = '{"projeto":"Utilitários BR","versao":"1.0.0","licenca":"MIT","modulos":["CPF/CNPJ","NF-e","JSON/XML","BRL","Texto"]}';
  const SAMPLE_XML = '<?xml version="1.0" encoding="UTF-8"?><documento><modelo>55</modelo><serie>1</serie><numero>1234</numero><valor>25430.85</valor></documento>';

  function setCodeMode(mode) {
    codeMode = mode;
    $('mode-json').classList.toggle('is-active', mode === 'json');
    $('mode-xml').classList.toggle('is-active', mode === 'xml');
    $('code-input').value = mode === 'json' ? SAMPLE_JSON : SAMPLE_XML;
    runCodeFormat(false);
  }

  function runCodeFormat(minify) {
    setText('err-code', '');
    setText('code-stats', '');
    try {
      const input = $('code-input').value;
      if (codeMode === 'json') {
        const res = u.formatarJSON(input, minify ? 0 : 2);
        $('code-output').value = res.saida;
        setText('code-stats', `${res.chaves} chave(s) · ${res.caracteres} caractere(s)`);
      } else {
        const res = u.formatarXML(input, minify);
        $('code-output').value = res.saida;
        setText('code-stats', `XML bem formado · ${res.caracteres} caractere(s)`);
      }
    } catch (err) {
      $('code-output').value = '';
      setText('err-code', err.message);
    }
  }

  // 4. BRL & Máscaras
  function updateBrl() {
    setText('err-brl', '');
    try {
      const raw = $('brl-input').value;
      setText('brl-formatted', u.formatarMoedaBRL(raw));
      setText('brl-extenso', u.valorPorExtensoBRL(raw));
    } catch (err) {
      setText('err-brl', err.message);
      setText('brl-formatted', '—');
      setText('brl-extenso', '—');
    }
  }

  function updateMasks() {
    setText('out-cep', u.formatarCEP($('mask-cep').value) || '—');
    setText('out-tel', u.formatarTelefoneBR($('mask-tel').value) || '—');
    setText('out-slug', u.gerarSlug($('mask-slug').value) || '—');
  }

  // 5. Texto & Timestamp
  function updateTextAnalysis() {
    const res = u.analisarTexto($('txt-input').value);
    const metrics = $('txt-metrics');
    metrics.textContent = '';
    [
      ['Caracteres', String(res.caracteres)],
      ['Sem espaços', String(res.caracteresSemEspaco)],
      ['Palavras', String(res.palavras)],
      ['Linhas', String(res.linhas)],
      ['Parágrafos', String(res.paragrafos)],
      ['Leitura estimada', `${res.leituraSegundos}s`],
    ].forEach(([k, v]) => {
      const div = document.createElement('div');
      div.className = 'kpi';
      const l = document.createElement('span');
      l.className = 'kpi-label';
      l.textContent = k;
      const val = document.createElement('strong');
      val.className = 'kpi-value';
      val.textContent = v;
      div.append(l, val);
      metrics.appendChild(div);
    });

    const cases = $('txt-cases');
    cases.textContent = '';
    [
      ['MAIÚSCULAS', res.maiusculas],
      ['camelCase', res.camelCase],
      ['snake_case', res.snakeCase],
      ['kebab-case', res.kebabCase],
    ].forEach(([label, text]) => {
      const row = document.createElement('div');
      row.className = 'case-item';
      const left = document.createElement('div');
      const sp = document.createElement('span');
      sp.className = 'gen-label';
      sp.textContent = label;
      const cd = document.createElement('code');
      cd.textContent = text || '—';
      left.append(sp, cd);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-outline';
      btn.textContent = 'Copiar';
      btn.addEventListener('click', () => copyText(text));

      row.append(left, btn);
      cases.appendChild(row);
    });
  }

  function updateTimestamp() {
    setText('err-ts', '');
    const out = $('ts-output');
    out.textContent = '';
    try {
      const res = u.converterTimestamp($('ts-input').value);
      [
        ['Horário de Brasília (BRT)', res.brasilia],
        ['ISO 8601 (UTC)', res.isoUtc],
        ['Unix (segundos)', String(res.unixSegundos)],
        ['Unix (milissegundos)', String(res.unixMilissegundos)],
      ].forEach(([k, v]) => {
        const row = document.createElement('div');
        row.className = 'breakdown-row';
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = v;
        row.append(dt, dd);
        out.appendChild(row);
      });
    } catch (err) {
      setText('err-ts', err.message);
    }
  }

  function init() {
    setText('footer-year', String(new Date().getFullYear()));
    initTheme();
    initTabs();

    // CPF/CNPJ
    $('doc-input').addEventListener('input', updateDocValidation);
    $('btn-gen-cpf').addEventListener('click', () => setText('gen-cpf-val', u.gerarCPF(true)));
    $('btn-gen-cnpj-num').addEventListener('click', () =>
      setText('gen-cnpj-num-val', u.gerarCNPJ({ alfanumerico: false, formatado: true }))
    );
    $('btn-gen-cnpj-alfa').addEventListener('click', () =>
      setText('gen-cnpj-alfa-val', u.gerarCNPJ({ alfanumerico: true, formatado: true }))
    );

    // Botões copiar genéricos
    document.querySelectorAll('.btn-copy').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = $(btn.dataset.copyTarget);
        if (target) copyText(target.textContent);
      });
    });

    // NF-e
    $('nfe-input').value = u.gerarChaveNFeExemplo();
    $('nfe-input').addEventListener('input', updateNFe);
    $('btn-nfe-sample').addEventListener('click', () => {
      $('nfe-input').value = u.gerarChaveNFeExemplo();
      updateNFe();
    });

    // JSON / XML
    $('mode-json').addEventListener('click', () => setCodeMode('json'));
    $('mode-xml').addEventListener('click', () => setCodeMode('xml'));
    $('btn-code-format').addEventListener('click', () => runCodeFormat(false));
    $('btn-code-minify').addEventListener('click', () => runCodeFormat(true));
    $('btn-code-sample').addEventListener('click', () => setCodeMode(codeMode));
    $('btn-code-copy').addEventListener('click', () => copyText($('code-output').value));

    // BRL & Máscaras
    $('brl-input').addEventListener('input', updateBrl);
    ['mask-cep', 'mask-tel', 'mask-slug'].forEach((id) => {
      $(id).addEventListener('input', updateMasks);
    });

    // Texto & Timestamp
    $('txt-input').addEventListener('input', updateTextAnalysis);
    $('ts-input').value = String(Math.floor(Date.now() / 1000));
    $('ts-input').addEventListener('input', updateTimestamp);
    $('btn-ts-now').addEventListener('click', () => {
      $('ts-input').value = String(Math.floor(Date.now() / 1000));
      updateTimestamp();
    });

    // Render inicial
    updateDocValidation();
    refreshGenerators();
    updateNFe();
    initXmlNFe();
    initBoleto();
    setCodeMode('json');
    updateBrl();
    updateMasks();
    updateTextAnalysis();
    updateTimestamp();
    initDevSec();
  }

  // 2B. Leitor Local de XML NF-e
  function renderXmlNFe(xmlTexto) {
    setText('err-xml-nfe', '');
    const summary = $('xml-nfe-summary');
    const dupsBody = $('xml-nfe-dups');
    const itensBody = $('xml-nfe-itens');
    summary.textContent = '';
    dupsBody.textContent = '';
    itensBody.textContent = '';

    try {
      const nota = nfeXml.lerXmlNFe(xmlTexto);
      const emiDoc = nota.emitente.documento.length === 14 ? u.formatarCNPJ(nota.emitente.documento) : u.formatarCPF(nota.emitente.documento);
      const dstDoc = nota.destinatario.documento.length === 14 ? u.formatarCNPJ(nota.destinatario.documento) : u.formatarCPF(nota.destinatario.documento);

      [
        ['NF-e / Série', `Nº ${nota.numero} · Série ${nota.serie} (Mod. ${nota.modelo})`, 'kpi-ok'],
        ['Valor Total da NF', u.formatarMoedaBRL(nota.totais.valorNota), 'kpi-ok'],
        ['Natureza da Operação', nota.naturezaOperacao || '—', ''],
        ['Emitente', `${nota.emitente.nome || '—'} (${emiDoc || '—'}) · ${nota.emitente.uf || '—'}`, ''],
        ['Destinatário', `${nota.destinatario.nome || '—'} (${dstDoc || '—'}) · ${nota.destinatario.uf || '—'}`, ''],
        ['Chave de Acesso', nota.chaveAcesso ? u.formatarChaveNFe(nota.chaveAcesso) : '—', ''],
      ].forEach(([label, val, cls]) => {
        const div = document.createElement('div');
        div.className = `kpi ${cls}`.trim();
        const sp = document.createElement('span');
        sp.className = 'kpi-label';
        sp.textContent = label;
        const st = document.createElement('strong');
        st.className = 'kpi-value';
        st.textContent = val;
        div.append(sp, st);
        summary.appendChild(div);
      });

      if (nota.duplicatas.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 3;
        td.className = 'muted';
        td.textContent = 'Sem duplicatas (<dup>) informadas no XML.';
        tr.appendChild(td);
        dupsBody.appendChild(tr);
      } else {
        nota.duplicatas.forEach((d) => {
          const tr = document.createElement('tr');
          const parts = d.vencimento.split('-');
          const vencBr = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : d.vencimento || '—';
          [d.numero, vencBr, u.formatarMoedaBRL(d.valor)].forEach((t) => {
            const td = document.createElement('td');
            td.textContent = t;
            tr.appendChild(td);
          });
          dupsBody.appendChild(tr);
        });
      }

      if (nota.itens.length === 0) {
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = 4;
        td.className = 'muted';
        td.textContent = 'Nenhum item encontrado.';
        tr.appendChild(td);
        itensBody.appendChild(tr);
      } else {
        nota.itens.forEach((it) => {
          const tr = document.createElement('tr');
          [it.codigo || String(it.ordem), it.descricao || '—', `${it.quantidade} ${it.unidade}`.trim(), u.formatarMoedaBRL(it.valorTotal)].forEach((t) => {
            const td = document.createElement('td');
            td.textContent = t;
            tr.appendChild(td);
          });
          itensBody.appendChild(tr);
        });
      }
    } catch (err) {
      setText('err-xml-nfe', err.message);
    }
  }

  function initXmlNFe() {
    const fileInput = $('xml-nfe-file');
    const dropzone = $('xml-dropzone');

    function handleFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        renderXmlNFe(String(reader.result || ''));
        showToast(`XML lido localmente: ${file.name}`);
      };
      reader.readAsText(file, 'utf-8');
    }

    fileInput.addEventListener('change', () => handleFile(fileInput.files[0]));
    $('btn-xml-nfe-sample').addEventListener('click', () => {
      renderXmlNFe(nfeXml.gerarXmlNFeExemplo());
      showToast('XML fictício carregado.');
    });

    dropzone.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dropzone.classList.remove('is-dragover');
      if (ev.dataTransfer && ev.dataTransfer.files[0]) {
        handleFile(ev.dataTransfer.files[0]);
      }
    });

    renderXmlNFe(nfeXml.gerarXmlNFeExemplo());
  }

  // 2C. Boleto FEBRABAN
  function updateBoleto() {
    const raw = $('boleto-input').value.trim();
    const grid = $('boleto-grid');
    grid.textContent = '';
    setText('err-boleto', '');
    if (!raw) return;

    try {
      const res = boleto.decodificarLinhaDigitavel(raw);
      const vencDetail =
        res.vencimento.ciclo === 'pos_2025'
          ? `${res.vencimento.dataVigente} (fator ${res.vencimento.fator} · ciclo pós-22/02/2025)`
          : res.vencimento.dataVigente;

      [
        ['Validação FEBRABAN', res.valido ? 'Linha digitável válida (Mód. 10 + Mód. 11)' : 'Dígito verificador inválido', res.valido ? 'kpi-ok' : 'kpi-err'],
        ['Banco Emissor', `${res.bancoCodigo} — ${res.bancoNome}`, ''],
        ['Valor Nominal', res.valorCentavos > 0 ? u.formatarMoedaBRL(res.valorReais) : 'Sem valor fixo (R$ 0,00)', 'kpi-ok'],
        ['Vencimento', vencDetail, ''],
        ['Moeda', `${res.moedaCodigo} — ${res.moedaNome}`, ''],
        ['DVs Conferidos', `C1:${res.camposValidos.campo1 ? 'OK' : 'ERRO'} · C2:${res.camposValidos.campo2 ? 'OK' : 'ERRO'} · C3:${res.camposValidos.campo3 ? 'OK' : 'ERRO'} · Geral:${res.camposValidos.dvGeral ? 'OK' : 'ERRO'}`, res.valido ? 'kpi-ok' : 'kpi-err'],
        ['Código de Barras (44d)', res.codigoBarras, ''],
        ['Linha Formatada', res.linhaFormatada, ''],
      ].forEach(([label, val, cls]) => {
        const div = document.createElement('div');
        div.className = `kpi ${cls}`.trim();
        const sp = document.createElement('span');
        sp.className = 'kpi-label';
        sp.textContent = label;
        const st = document.createElement('strong');
        st.className = 'kpi-value';
        st.textContent = val;
        div.append(sp, st);
        grid.appendChild(div);
      });
    } catch (err) {
      setText('err-boleto', err.message);
    }
  }

  function initBoleto() {
    $('boleto-input').value = boleto.gerarBoletoExemplo();
    $('boleto-input').addEventListener('input', updateBoleto);
    $('btn-boleto-sample').addEventListener('click', () => {
      $('boleto-input').value = boleto.gerarBoletoExemplo();
      updateBoleto();
    });
    updateBoleto();
  }

  // 6. Dev & Segurança
  function initDevSec() {
    const runPw = () => {
      setText('pw-len-label', $('pw-length').value);
      try {
        const res = devSec.gerarSenhaForte({
          tamanho: Number($('pw-length').value),
          maiusculas: $('pw-upper').checked,
          minusculas: $('pw-lower').checked,
          numeros: $('pw-num').checked,
          simbolos: $('pw-sym').checked,
        });
        setText('gen-pw-val', res.senha);
        setText('pw-strength', `${res.forca} (${res.entropiaBits} bits)`);
      } catch (err) {
        setText('gen-pw-val', err.message);
        setText('pw-strength', '—');
      }
    };

    $('btn-b64-enc').addEventListener('click', () => {
      setText('err-b64', '');
      $('b64-output').value = devSec.codificarBase64Utf8($('b64-input').value);
    });
    $('btn-b64-dec').addEventListener('click', () => {
      setText('err-b64', '');
      try {
        $('b64-output').value = devSec.decodificarBase64Utf8($('b64-input').value);
      } catch (err) {
        setText('err-b64', err.message);
      }
    });
    $('btn-url-enc').addEventListener('click', () => {
      setText('err-b64', '');
      $('b64-output').value = encodeURIComponent($('b64-input').value);
    });
    $('btn-url-dec').addEventListener('click', () => {
      setText('err-b64', '');
      try {
        $('b64-output').value = decodeURIComponent($('b64-input').value);
      } catch (err) {
        setText('err-b64', 'URL codificada inválida.');
      }
    });
    $('btn-b64-copy').addEventListener('click', () => copyText($('b64-output').value));

    $('btn-gen-uuid').addEventListener('click', () => setText('gen-uuid-val', devSec.gerarUuidV4()));
    $('btn-gen-pw').addEventListener('click', runPw);
    ['pw-length', 'pw-upper', 'pw-lower', 'pw-num', 'pw-sym'].forEach((id) => {
      $(id).addEventListener('input', runPw);
      $(id).addEventListener('change', runPw);
    });

    $('b64-output').value = devSec.codificarBase64Utf8($('b64-input').value);
    setText('gen-uuid-val', devSec.gerarUuidV4());
    runPw();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
