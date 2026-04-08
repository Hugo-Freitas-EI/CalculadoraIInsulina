// app.js — Calculador HC

const HC_POR_EQ = 15;

const state = {
  refeicao: [],
  receita:  [],
  grupos:   [],
  alimentosPorGrupo: {},
  ncContexto: null, // 'refeicao' | 'receita' | 'bd'
  bdNC: [],
  historicoRefeicoes: [],
  historicoReceitas:  [],
};

// ── INIT ──────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  setupTabs();
  setupSubTabs();
  initAuth();
  await carregarGrupos();
  if (Auth.isLoggedIn()) {
    await carregarBDNC();
    await carregarHistoricoRefeicoes();
    await carregarReceitasGuardadas();
  }
});

// ── TABS ──────────────────────────────────
function setupTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      document.getElementById('tab-' + tab).classList.add('active');
      if (tab === 'lista') renderListaAPI();
      if (tab === 'guardado') {
        await carregarHistoricoRefeicoes();
        await carregarReceitasGuardadas();
        await carregarBDNC();
      }
    });
  });
}

function setupSubTabs() {
  document.querySelectorAll('.sub-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sub-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.sub-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('sub-' + btn.dataset.subtab).classList.add('active');
    });
  });
}

// ── GRUPOS ────────────────────────────────
async function carregarGrupos() {
  try {
    state.grupos = await Catalogo.grupos();
  } catch {
    state.grupos = [...new Set(ALIMENTOS_DB.map(a => a.grupo))].sort();
  }
  ['ref-grupo', 'rec-grupo', 'lista-grupo'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const first = sel.querySelector('option[value=""]');
    sel.innerHTML = '';
    if (first) sel.appendChild(first);
    state.grupos.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g; opt.textContent = g;
      sel.appendChild(opt);
    });
  });
}

async function filtrarAlimentos(prefix) {
  // Ao mudar grupo, limpar selecção actual e cache
  limparSelecaoAlimento(prefix);
  const grupo = document.getElementById(prefix + '-grupo').value;
  // Pré-carregar alimentos do grupo seleccionado
  if (grupo && !state.alimentosPorGrupo[grupo]) {
    try {
      state.alimentosPorGrupo[grupo] = await Catalogo.porGrupo(grupo);
    } catch { /* usa fallback local */ }
  }
}

function limparSelecaoAlimento(prefix) {
  document.getElementById(prefix + '-alimento-search').value = '';
  document.getElementById(prefix + '-alimento-val').value    = '';
  document.getElementById(prefix + '-alimento-search').classList.remove('input-selected');
  fecharDropdown(prefix);
}

// ── SEARCH DROPDOWN ───────────────────────
let searchTimers = {};

function onAlimentoSearch(prefix) {
  const query = document.getElementById(prefix + '-alimento-search').value.trim();
  // Limpar valor seleccionado se o utilizador apagar o texto
  if (!query) {
    document.getElementById(prefix + '-alimento-val').value = '';
    document.getElementById(prefix + '-alimento-search').classList.remove('input-selected');
    fecharDropdown(prefix);
    return;
  }
  clearTimeout(searchTimers[prefix]);
  searchTimers[prefix] = setTimeout(() => renderDropdown(prefix, query), 200);
}

function onAlimentoFocus(prefix) {
  const query = document.getElementById(prefix + '-alimento-search').value.trim();
  if (query.length >= 1) renderDropdown(prefix, query);
  else mostrarDropdownGrupo(prefix);
}

function onAlimentoBlur(prefix) {
  // Delay para permitir clique no item
  setTimeout(() => fecharDropdown(prefix), 180);
}

function fecharDropdown(prefix) {
  const dd = document.getElementById(prefix + '-alimento-dropdown');
  dd.classList.remove('open');
  dd.innerHTML = '';
}

async function mostrarDropdownGrupo(prefix) {
  const grupo = document.getElementById(prefix + '-grupo').value;
  if (!grupo) return;
  const lista = await obterListaAlimentos(prefix, '');
  renderDropdownItens(prefix, lista.slice(0, 30));
}

async function renderDropdown(prefix, query) {
  const dd = document.getElementById(prefix + '-alimento-dropdown');
  dd.innerHTML = '<div class="dropdown-empty">A pesquisar...</div>';
  dd.classList.add('open');

  const lista = await obterListaAlimentos(prefix, query);

  if (!lista.length) {
    dd.innerHTML = '<div class="dropdown-empty">Nenhum alimento encontrado.</div>';
    return;
  }

  dd.innerHTML = '';
  lista.slice(0, 40).forEach((a, i) => {
    const div = document.createElement('div');
    div.className = 'dropdown-item';
    div.dataset.idx = i;
    div.innerHTML = `
      <div class="dropdown-item-nome">${escapeHtml(a.nome)}</div>
      <div class="dropdown-item-hc">${a.hc100} g HC/100g · ${a.fonte || ''}</div>`;
    div.addEventListener('mousedown', () => selecionarAlimento(prefix, a));
    dd.appendChild(div);
  });
}

async function obterListaAlimentos(prefix, query) {
  const grupo = document.getElementById(prefix + '-grupo').value;
  const q     = query.toLowerCase();

  // Tentar API primeiro
  try {
    if (query.length >= 2) {
      const json = await Catalogo.pesquisar(query, grupo, 40);
      return json.data;
    } else if (grupo) {
      if (!state.alimentosPorGrupo[grupo])
        state.alimentosPorGrupo[grupo] = await Catalogo.porGrupo(grupo);
      const lista = state.alimentosPorGrupo[grupo];
      return q ? lista.filter(a => a.nome.toLowerCase().includes(q)) : lista;
    }
  } catch { /* fallback local */ }

  // Fallback local
  let lista = ALIMENTOS_DB.map(a => ({ nome: a.nome, hc100: a.hc, fonte: a.fonte, grupo: a.grupo }));
  if (grupo) lista = lista.filter(a => a.grupo === grupo);
  if (q)     lista = lista.filter(a => a.nome.toLowerCase().includes(q));
  return lista.sort((a,b) => a.nome.localeCompare(b.nome));
}

function selecionarAlimento(prefix, alimento) {
  const searchEl = document.getElementById(prefix + '-alimento-search');
  const valEl    = document.getElementById(prefix + '-alimento-val');
  searchEl.value = alimento.nome + ' (' + alimento.hc100 + ' g HC/100g)';
  valEl.value    = JSON.stringify({ nome: alimento.nome, hc100: alimento.hc100, fonte: alimento.fonte });
  searchEl.classList.add('input-selected');
  fecharDropdown(prefix);
  // Focar no campo de quantidade
  setTimeout(() => document.getElementById(prefix + '-qty').focus(), 50);
}

// ── ADICIONAR CATALOGADO ──────────────────
function adicionarAlimentoCatalogado(contexto) {
  const prefix  = contexto === 'refeicao' ? 'ref' : 'rec';
  const raw     = document.getElementById(prefix + '-alimento-val').value;
  const qty     = parseFloat(document.getElementById(prefix + '-qty').value);
  if (!raw)          { showToast('Selecione ou pesquise um alimento.', true); return; }
  if (!qty || qty <= 0) { showToast('Insira uma quantidade válida.', true); return; }
  const a = JSON.parse(raw);
  state[contexto].push({ nome: a.nome, qty, hc100: a.hc100, hc: (a.hc100 * qty) / 100, nc: false, fonte: a.fonte });
  document.getElementById(prefix + '-qty').value = '';
  limparSelecaoAlimento(prefix);
  renderTabela(contexto);
  showToast('✓ ' + a.nome + ' adicionado.');
}

// ── MODAL NC ──────────────────────────────
function abrirModalNC(contexto) {
  state.ncContexto = contexto;
  document.getElementById('nc-nome').value  = '';
  document.getElementById('nc-hc100').value = '';
  document.getElementById('nc-qty').value   = '';
  // Na BD não precisa de quantidade
  const qtyGroup = document.getElementById('nc-qty').closest('.form-group') || document.getElementById('nc-qty').parentElement;
  if (contexto === 'bd') {
    document.getElementById('nc-qty').style.display = 'none';
    if (qtyGroup) qtyGroup.style.display = 'none';
  } else {
    document.getElementById('nc-qty').style.display = '';
    if (qtyGroup) qtyGroup.style.display = '';
  }
  document.getElementById('modal-nc').classList.add('open');
  setTimeout(() => document.getElementById('nc-nome').focus(), 100);
}

function fecharModalNC() {
  document.getElementById('modal-nc').classList.remove('open');
}

async function submitNC() {
  const nome    = document.getElementById('nc-nome').value.trim();
  const hc100   = parseFloat(document.getElementById('nc-hc100').value);
  const qty     = parseFloat(document.getElementById('nc-qty').value);
  const guardar = document.getElementById('nc-guardar').checked;
  const contexto = state.ncContexto;

  if (!nome)                    { showToast('Insira o nome do alimento.', true); return; }
  if (isNaN(hc100) || hc100 < 0) { showToast('Insira um valor de HC válido.', true); return; }
  if (contexto !== 'bd' && (!qty || qty <= 0)) { showToast('Insira uma quantidade válida.', true); return; }

  let alimentoNcId = undefined;

  if (guardar && CONFIG.getToken()) {
    try {
      const existente = state.bdNC.find(e => e.nome.toLowerCase() === nome.toLowerCase());
      if (existente) {
        alimentoNcId = existente.id;
      } else {
        const criado = await AlimentosNC.criar({ nome, hcPor100: hc100 });
        alimentoNcId = criado.id;
        await carregarBDNC();
      }
    } catch (err) {
      showToast('⚠ Não foi possível guardar na BD: ' + err.message, true);
    }
  }

  if (contexto !== 'bd') {
    state[contexto].push({ nome, qty, hc100, hc: (hc100 * qty) / 100, nc: true, alimentoNcId });
    renderTabela(contexto);
    showToast(guardar ? '✓ Adicionado + guardado na BD!' : '✓ ' + nome + ' adicionado.');
  } else {
    await carregarBDNC();
    showToast('✓ Alimento guardado na BD!');
  }

  fecharModalNC();
}

// ── RENDER TABELA ─────────────────────────
function renderTabela(contexto) {
  const listEl  = document.getElementById(contexto === 'refeicao' ? 'ref-list' : 'rec-list');
  const emptyEl = document.getElementById(contexto === 'refeicao' ? 'ref-empty' : 'rec-empty');
  const items   = state[contexto];

  listEl.innerHTML = '';

  if (!items.length) {
    listEl.appendChild(emptyEl || criarEmpty(contexto));
    atualizarTotalsBar(contexto);
    return;
  }

  items.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'item-row';
    div.innerHTML = `
      <span class="item-name">${escapeHtml(item.nome)}${item.nc ? '<span class="nc-tag">Manual</span>' : ''}</span>
      <span class="item-qty">${item.qty}g</span>
      <span class="item-hc">${item.hc.toFixed(1)}g</span>
      <button class="btn-danger" onclick="removerItem('${contexto}',${i})">✕</button>`;
    listEl.appendChild(div);
  });

  atualizarTotalsBar(contexto);
}

function criarEmpty(contexto) {
  const div = document.createElement('div');
  div.className = 'empty-list';
  div.id = contexto === 'refeicao' ? 'ref-empty' : 'rec-empty';
  div.textContent = contexto === 'refeicao' ? 'Nenhum alimento adicionado ainda.' : 'Nenhum ingrediente adicionado ainda.';
  return div;
}

function removerItem(contexto, idx) {
  state[contexto].splice(idx, 1);
  renderTabela(contexto);
}

function limparTabela(contexto) {
  state[contexto] = [];
  renderTabela(contexto);
}

// ── TOTALS BAR ────────────────────────────
function atualizarTotalsBar(contexto) {
  const items   = state[contexto];
  const hcTotal = items.reduce((s, i) => s + i.hc, 0);
  const barEl   = document.getElementById(contexto === 'refeicao' ? 'ref-totals-bar' : 'rec-totals-bar');

  if (!items.length) { barEl.style.display = 'none'; return; }
  barEl.style.display = 'flex';

  if (contexto === 'refeicao') {
    document.getElementById('ref-hc-total').textContent = hcTotal.toFixed(1) + ' g';
    document.getElementById('ref-eq-total').textContent = 'EQ ' + (hcTotal / HC_POR_EQ).toFixed(1);
  } else {
    document.getElementById('rec-hc-total').textContent = hcTotal.toFixed(1) + ' g';
    calcularReceita();
  }
}

function calcularReceita() {
  const hcTotal  = state.receita.reduce((s, i) => s + i.hc, 0);
  const totalQty = parseFloat(document.getElementById('rec-total-qty')?.value) || 0;
  const doseQty  = parseFloat(document.getElementById('rec-dose-qty')?.value)  || 0;
  const hcDose   = totalQty > 0 ? (hcTotal / totalQty) * doseQty : 0;
  document.getElementById('rec-hc-total').textContent = hcTotal.toFixed(1) + ' g';
  document.getElementById('rec-hc-dose').textContent  = doseQty > 0 ? hcDose.toFixed(1) + ' g' : '— g';
  document.getElementById('rec-eq-total').textContent = doseQty > 0 ? 'EQ ' + (hcDose / HC_POR_EQ).toFixed(1) : 'EQ —';
}

// ── MODAL GUARDAR REFEIÇÃO ────────────────
function abrirModalGuardarRef() {
  if (!state.refeicao.length) { showToast('A refeição está vazia.', true); return; }
  if (!CONFIG.getToken()) { showToast('Precisas de estar autenticado.', true); return; }
  const hcTotal = state.refeicao.reduce((s, i) => s + i.hc, 0);
  document.getElementById('ref-nome-guardar').value = '';
  document.getElementById('ref-totals-mini').innerHTML = `
    <div class="total-block"><span class="total-label">HC Total</span><span class="total-value">${hcTotal.toFixed(1)} g</span></div>
    <div class="total-block"><span class="total-label">Equivalências</span><span class="total-value">EQ ${(hcTotal / HC_POR_EQ).toFixed(1)}</span></div>
    <div class="total-block"><span class="total-label">Alimentos</span><span class="total-value">${state.refeicao.length}</span></div>`;
  document.getElementById('modal-guardar-ref').classList.add('open');
  setTimeout(() => document.getElementById('ref-nome-guardar').focus(), 100);
}

async function confirmarGuardarRefeicao() {
  const nome = document.getElementById('ref-nome-guardar').value.trim();
  if (!nome) { showToast('Insere um nome para a refeição.', true); return; }
  try {
    await Refeicoes.criar({
      nome,
      itens: state.refeicao.map(item => ({
        nomeAlimento: String(item.nome),
        hcPor100: Number(item.hc100),
        quantidade: Number(item.qty),
        isCatalogado: item.nc === true ? false : true,
        ...(item.fonte && { fonte: item.fonte }),
        ...(item.alimentoNcId && { alimentoNcId: item.alimentoNcId }),
      })),
    });
    fecharModal('modal-guardar-ref');
    showToast('✓ Refeição "' + nome + '" guardada!');
    state.refeicao = [];
    renderTabela('refeicao');
  } catch (err) {
    showToast('Erro: ' + err.message, true);
  }
}

// ── MODAL GUARDAR RECEITA ─────────────────
function abrirModalGuardarRec() {
  if (!state.receita.length) { showToast('A receita está vazia.', true); return; }
  if (!CONFIG.getToken()) { showToast('Precisas de estar autenticado.', true); return; }
  const hcTotal = state.receita.reduce((s, i) => s + i.hc, 0);
  document.getElementById('rec-nome-guardar').value = '';
  document.getElementById('rec-total-qty').value    = '';
  document.getElementById('rec-dose-qty').value     = '';
  document.getElementById('rec-totals-mini').innerHTML = `
    <div class="total-block"><span class="total-label">HC Total</span><span class="total-value">${hcTotal.toFixed(1)} g</span></div>
    <div class="total-block"><span class="total-label">Ingredientes</span><span class="total-value">${state.receita.length}</span></div>`;
  document.getElementById('modal-guardar-rec').classList.add('open');
  setTimeout(() => document.getElementById('rec-nome-guardar').focus(), 100);
}

async function confirmarGuardarReceita() {
  const nome     = document.getElementById('rec-nome-guardar').value.trim();
  const totalQty = parseFloat(document.getElementById('rec-total-qty').value);
  const doseQty  = parseFloat(document.getElementById('rec-dose-qty').value);
  if (!nome)               { showToast('Insere um nome para a receita.', true); return; }
  if (!totalQty || totalQty <= 0) { showToast('Insere a quantidade total da receita.', true); return; }
  if (!doseQty  || doseQty  <= 0) { showToast('Insere a quantidade por dose.', true); return; }
  try {
    await Receitas.criar({
      nome,
      quantidadeTotal: Number(totalQty),
      quantidadeDose:  Number(doseQty),
      ingredientes: state.receita.map(item => ({
        nomeAlimento: String(item.nome),
        hcPor100: Number(item.hc100),
        quantidade: Number(item.qty),
        isCatalogado: item.nc === true ? false : true,
        ...(item.fonte && { fonte: item.fonte }),
        ...(item.alimentoNcId && { alimentoNcId: item.alimentoNcId }),
      })),
    });
    fecharModal('modal-guardar-rec');
    showToast('✓ Receita "' + nome + '" guardada!');
    state.receita = [];
    renderTabela('receita');
  } catch (err) {
    showToast('Erro: ' + err.message, true);
  }
}

function fecharModal(id) {
  document.getElementById(id).classList.remove('open');
}

// ── LISTA ─────────────────────────────────
let listaTimer = null;
function filtrarLista() {
  clearTimeout(listaTimer);
  listaTimer = setTimeout(() => renderListaAPI(), 300);
}

async function renderListaAPI() {
  const search = (document.getElementById('lista-search').value || '').trim();
  const grupo  = document.getElementById('lista-grupo').value;
  const listEl = document.getElementById('lista-list');
  listEl.innerHTML = '<div class="empty-list">A carregar...</div>';
  try {
    const json = await Catalogo.pesquisar(search, grupo, 100);
    const info = document.getElementById('lista-info');
    if (info) info.textContent = json.meta.total + ' alimentos';
    listEl.innerHTML = '';
    if (!json.data.length) { listEl.innerHTML = '<div class="empty-list">Nenhum alimento encontrado.</div>'; return; }
    json.data.forEach(a => {
      const div = document.createElement('div');
      div.className = 'lista-item';
      div.innerHTML = `
        <div class="lista-item-nome">${escapeHtml(a.nome)}</div>
        <div class="lista-item-meta">
          <span class="lista-grupo-tag">${escapeHtml(a.grupo)}</span>
          <span class="lista-item-hc">${a.hc100} g HC/100g · ${a.fonte}</span>
        </div>`;
      listEl.appendChild(div);
    });
  } catch {
    renderListaLocal();
  }
}

function renderListaLocal() {
  const search = (document.getElementById('lista-search').value || '').toLowerCase();
  const grupo  = document.getElementById('lista-grupo').value;
  const listEl = document.getElementById('lista-list');
  const lista  = ALIMENTOS_DB
    .filter(a => (!grupo || a.grupo === grupo) && (!search || a.nome.toLowerCase().includes(search)))
    .sort((a,b) => a.nome.localeCompare(b.nome));
  listEl.innerHTML = '';
  lista.forEach(a => {
    const div = document.createElement('div');
    div.className = 'lista-item';
    div.innerHTML = `
      <div class="lista-item-nome">${escapeHtml(a.nome)}</div>
      <div class="lista-item-meta">
        <span class="lista-grupo-tag">${escapeHtml(a.grupo)}</span>
        <span class="lista-item-hc">${a.hc} g HC/100g · ${a.fonte}</span>
      </div>`;
    listEl.appendChild(div);
  });
}

// ── HISTÓRICO REFEIÇÕES ───────────────────
async function carregarHistoricoRefeicoes() {
  if (!CONFIG.getToken()) return;
  try {
    const json = await Refeicoes.listar(1, 50);
    state.historicoRefeicoes = json.data;
    renderHistorico();
  } catch (err) { console.warn(err.message); }
}

function renderHistorico() {
  const listEl = document.getElementById('hist-list');
  listEl.innerHTML = '';
  if (!state.historicoRefeicoes.length) {
    listEl.innerHTML = '<div class="empty-list">Nenhuma refeição guardada ainda.</div>';
    return;
  }
  state.historicoRefeicoes.forEach(r => {
    const div = document.createElement('div');
    div.className = 'saved-item';
    div.innerHTML = `
      <div class="saved-item-info">
        <div class="saved-item-nome">${escapeHtml(r.nome || '—')}</div>
        <div class="saved-item-meta">${new Date(r.data).toLocaleDateString('pt-PT')} · ${r.itens?.length || 0} alimentos</div>
      </div>
      <div class="saved-item-hc">
        <div class="saved-item-hc-val">${parseFloat(r.hcTotal).toFixed(1)}g HC</div>
        <div class="saved-item-eq">EQ ${parseFloat(r.equivalencias).toFixed(1)}</div>
      </div>
      <button class="btn-danger" onclick="eliminarRefeicao('${r.id}')">✕</button>`;
    listEl.appendChild(div);
  });
}

async function eliminarRefeicao(id) {
  try {
    await Refeicoes.eliminar(id);
    showToast('Refeição eliminada.');
    await carregarHistoricoRefeicoes();
  } catch (err) { showToast('Erro: ' + err.message, true); }
}

// ── RECEITAS GUARDADAS ────────────────────
async function carregarReceitasGuardadas() {
  if (!CONFIG.getToken()) return;
  try {
    const json = await Receitas.listar(1, 50);
    state.historicoReceitas = json.data;
    renderReceitasGuardadas();
  } catch (err) { console.warn(err.message); }
}

function renderReceitasGuardadas() {
  const listEl = document.getElementById('rg-list');
  listEl.innerHTML = '';
  if (!state.historicoReceitas.length) {
    listEl.innerHTML = '<div class="empty-list">Nenhuma receita guardada ainda.</div>';
    return;
  }
  state.historicoReceitas.forEach(r => {
    const div = document.createElement('div');
    div.className = 'saved-item';
    div.innerHTML = `
      <div class="saved-item-info">
        <div class="saved-item-nome">${escapeHtml(r.nome || '—')}</div>
        <div class="saved-item-meta">Dose: ${parseFloat(r.quantidadeDose).toFixed(0)}g · ${r.ingredientes?.length || 0} ingredientes</div>
      </div>
      <div class="saved-item-hc">
        <div class="saved-item-hc-val">${parseFloat(r.hcPorDose).toFixed(1)}g/dose</div>
        <div class="saved-item-eq">EQ ${parseFloat(r.equivalencias).toFixed(1)}</div>
      </div>
      <button class="btn-danger" onclick="eliminarReceita('${r.id}')">✕</button>`;
    listEl.appendChild(div);
  });
}

async function eliminarReceita(id) {
  try {
    await Receitas.eliminar(id);
    showToast('Receita eliminada.');
    await carregarReceitasGuardadas();
  } catch (err) { showToast('Erro: ' + err.message, true); }
}

// ── BD NC ─────────────────────────────────
async function carregarBDNC() {
  if (!CONFIG.getToken()) return;
  const search = (document.getElementById('bd-search')?.value || '').trim();
  try {
    const json = await AlimentosNC.listar(search, 1, 50);
    state.bdNC = json.data;
    renderBDNC(json);
  } catch (err) { console.warn(err.message); }
}

function renderBDNC(json) {
  const listEl = document.getElementById('bd-list');
  listEl.innerHTML = '';
  if (!json.data.length) {
    listEl.innerHTML = '<div class="empty-list">Nenhum alimento registado ainda.</div>';
    return;
  }
  json.data.forEach(e => {
    const div = document.createElement('div');
    div.className = 'saved-item';
    div.innerHTML = `
      <div class="saved-item-info">
        <div class="saved-item-nome">${escapeHtml(e.nome)}</div>
        <div class="saved-item-meta">${e.fonte || '—'} · ${new Date(e.createdAt).toLocaleDateString('pt-PT')}</div>
      </div>
      <div class="saved-item-hc">
        <div class="saved-item-hc-val">${parseFloat(e.hcPor100).toFixed(1)}g/100g</div>
      </div>
      <button class="btn-danger" onclick="eliminarNC('${e.id}')">✕</button>`;
    listEl.appendChild(div);
  });
}

let bdTimer = null;
function filtrarBD() {
  clearTimeout(bdTimer);
  bdTimer = setTimeout(() => carregarBDNC(), 300);
}

async function eliminarNC(id) {
  try {
    await AlimentosNC.eliminar(id);
    showToast('Alimento eliminado.');
    await carregarBDNC();
  } catch (err) { showToast('Erro: ' + err.message, true); }
}

// ── UTILITÁRIOS ───────────────────────────
function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

let toastTimer = null;
function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.toggle('error', isError);
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}
