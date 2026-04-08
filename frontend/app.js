// app.js — Calculador HC (ligado à API REST)

// =============================================
// ESTADO GLOBAL
// =============================================
const state = {
  refeicao: [],
  receita:  [],
  grupos:   [],
  alimentosPorGrupo: {},
  // Histórico de refeições e receitas guardadas
  historicoRefeicoes: [],
  historicoReceitas:  [],
  // BD de não catalogados vinda da API
  bdNC: [],
  bdNCPage: 1,
};

// =============================================
// INICIALIZAÇÃO
// =============================================
document.addEventListener('DOMContentLoaded', async () => {
  setupNavTabs();
  setupNavToggle();
  setupTokenBanner();
  await carregarGrupos();
  await carregarBDNC();
});

// =============================================
// TOKEN BANNER
// =============================================
function setupTokenBanner() {
  const token = CONFIG.getToken();
  const banner = document.getElementById('token-banner');
  if (!token && banner) banner.style.display = 'flex';
}

async function guardarToken() {
  const input = document.getElementById('token-input');
  const token = input?.value?.trim();
  if (!token) { showToast('Cola o token JWT no campo.', true); return; }
  CONFIG.setToken(token);
  document.getElementById('token-banner').style.display = 'none';
  showToast('✓ Token guardado! A carregar dados...');
  await carregarBDNC();
  await carregarHistoricoRefeicoes();
  await carregarReceitasGuardadas();
}

// =============================================
// NAVEGAÇÃO
// =============================================
function setupNavTabs() {
  document.querySelectorAll('.nav-link[data-tab]').forEach(link => {
    link.addEventListener('click', async e => {
      e.preventDefault();
      const tab = link.dataset.tab;
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      link.classList.add('active');
      document.getElementById('tab-' + tab).classList.add('active');
      document.querySelector('.nav-links').classList.remove('open');

      if (tab === 'lista')     renderListaAPI();
      if (tab === 'bd')        await carregarBDNC();
      if (tab === 'historico') await carregarHistoricoRefeicoes();
      if (tab === 'receitas-guardadas') await carregarReceitasGuardadas();
    });
  });
}

function setupNavToggle() {
  document.getElementById('navToggle').addEventListener('click', () => {
    document.querySelector('.nav-links').classList.toggle('open');
  });
}

// =============================================
// GRUPOS E ALIMENTOS — API
// =============================================
async function carregarGrupos() {
  try {
    state.grupos = await Catalogo.grupos();
  } catch {
    state.grupos = [...new Set(ALIMENTOS_DB.map(a => a.grupo))].sort();
    console.warn('API indisponível — a usar dados locais.');
  }
  populateGruposUI();
}

function populateGruposUI() {
  ['ref-grupo', 'rec-grupo', 'lista-grupo'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const firstOpt = sel.querySelector('option[value=""]');
    sel.innerHTML = '';
    if (firstOpt) sel.appendChild(firstOpt);
    state.grupos.forEach(g => {
      const opt = document.createElement('option');
      opt.value = g; opt.textContent = g;
      sel.appendChild(opt);
    });
  });
}

async function filtrarAlimentos(prefix) {
  const grupoSel    = document.getElementById(prefix + '-grupo').value;
  const alimentoSel = document.getElementById(prefix + '-alimento');
  alimentoSel.innerHTML = '<option value="">A carregar...</option>';
  alimentoSel.disabled = true;

  try {
    let lista;
    if (grupoSel) {
      if (!state.alimentosPorGrupo[grupoSel]) {
        state.alimentosPorGrupo[grupoSel] = await Catalogo.porGrupo(grupoSel);
      }
      lista = state.alimentosPorGrupo[grupoSel];
    } else {
      lista = ALIMENTOS_DB.map(a => ({ nome: a.nome, hc100: a.hc, fonte: a.fonte }));
    }

    alimentoSel.innerHTML = '<option value="">— Selecionar Alimento —</option>';
    lista.forEach(a => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ nome: a.nome, hc100: a.hc100, fonte: a.fonte });
      opt.textContent = `${a.nome} (${a.hc100} g HC/100g)`;
      alimentoSel.appendChild(opt);
    });
  } catch {
    const lista = grupoSel ? ALIMENTOS_DB.filter(a => a.grupo === grupoSel) : ALIMENTOS_DB;
    alimentoSel.innerHTML = '<option value="">— Selecionar Alimento —</option>';
    lista.sort((a,b) => a.nome.localeCompare(b.nome)).forEach(a => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ nome: a.nome, hc100: a.hc, fonte: a.fonte });
      opt.textContent = `${a.nome} (${a.hc} g HC/100g)`;
      alimentoSel.appendChild(opt);
    });
  } finally {
    alimentoSel.disabled = false;
  }
}

// =============================================
// ADICIONAR ALIMENTO CATALOGADO
// =============================================
function adicionarAlimentoCatalogado(contexto) {
  const prefix = contexto === 'refeicao' ? 'ref' : 'rec';
  const alimentoRaw = document.getElementById(prefix + '-alimento').value;
  const qty = parseFloat(document.getElementById(prefix + '-qty').value);

  if (!alimentoRaw) { showToast('Selecione um alimento.', true); return; }
  if (!qty || qty <= 0) { showToast('Insira uma quantidade válida.', true); return; }

  const alimento = JSON.parse(alimentoRaw);
  state[contexto].push({
    nome: alimento.nome, qty, hc100: alimento.hc100,
    hc: (alimento.hc100 * qty) / 100, nc: false, fonte: alimento.fonte,
  });
  renderTabela(contexto);
  document.getElementById(prefix + '-qty').value = '';
  showToast('✓ ' + alimento.nome + ' adicionado.');
}

// =============================================
// ADICIONAR ALIMENTO NÃO CATALOGADO
// =============================================
async function adicionarNaoCatalogado(contexto) {
  const prefix  = contexto === 'refeicao' ? 'ref' : 'rec';
  const nome    = document.getElementById(prefix + '-nc-nome').value.trim();
  const hc100   = parseFloat(document.getElementById(prefix + '-nc-hc100').value);
  const qty     = parseFloat(document.getElementById(prefix + '-nc-qty').value);
  const guardar = document.getElementById(prefix + '-nc-guardar').checked;

  if (!nome)                   { showToast('Insira o nome do alimento.', true); return; }
  if (isNaN(hc100) || hc100 < 0) { showToast('Insira um valor de HC válido.', true); return; }
  if (!qty || qty <= 0)        { showToast('Insira uma quantidade válida.', true); return; }

  let alimentoNcId = undefined;

  if (guardar && CONFIG.getToken()) {
    try {
      // Verifica se já existe na BD da API
      const existente = state.bdNC.find(e => e.nome.toLowerCase() === nome.toLowerCase());
      if (existente) {
        alimentoNcId = existente.id;
        showToast('✓ Adicionado (alimento já existe na BD).');
      } else {
        const criado = await AlimentosNC.criar({ nome, hcPor100: hc100 });
        alimentoNcId = criado.id;
        await carregarBDNC();
        showToast('✓ Adicionado + guardado na BD!');
      }
    } catch (err) {
      showToast('⚠ Adicionado mas não guardado na BD: ' + err.message, true);
    }
  } else {
    showToast('✓ ' + nome + ' adicionado.');
  }

  state[contexto].push({
    nome, qty, hc100, hc: (hc100 * qty) / 100, nc: true, alimentoNcId,
  });
  renderTabela(contexto);

  document.getElementById(prefix + '-nc-nome').value  = '';
  document.getElementById(prefix + '-nc-hc100').value = '';
  document.getElementById(prefix + '-nc-qty').value   = '';
}

// =============================================
// GUARDAR REFEIÇÃO NA API
// =============================================
async function guardarRefeicao() {
  if (!CONFIG.getToken()) { showToast('Define o token JWT primeiro.', true); return; }
  if (!state.refeicao.length) { showToast('A refeição está vazia.', true); return; }

  try {
    const payload = {
      nome: `Refeição ${new Date().toLocaleDateString('pt-PT')}`,
      itens: state.refeicao.map(item => {
        const entry = {
          nomeAlimento: String(item.nome),
          hcPor100: Number(item.hc100),
          quantidade: Number(item.qty),
          isCatalogado: item.nc === true ? false : true,
        };
        if (item.fonte)       entry.fonte       = item.fonte;
        if (item.alimentoNcId) entry.alimentoNcId = item.alimentoNcId;
        return entry;
      }),
    };

    await Refeicoes.criar(payload);
    showToast('✓ Refeição guardada na base de dados!');
    state.refeicao = [];
    renderTabela('refeicao');
  } catch (err) {
    showToast('Erro ao guardar: ' + err.message, true);
  }
}

// =============================================
// GUARDAR RECEITA NA API
// =============================================
async function guardarReceita() {
  if (!CONFIG.getToken()) { showToast('Define o token JWT primeiro.', true); return; }
  if (!state.receita.length) { showToast('A receita está vazia.', true); return; }

  const nomeReceita = document.getElementById('rec-nome-receita')?.value?.trim();
  const totalQty = parseFloat(document.getElementById('rec-total-qty').value);
  const doseQty  = parseFloat(document.getElementById('rec-dose-qty').value);

  if (!nomeReceita)           { showToast('Insira o nome da receita.', true); return; }
  if (!totalQty || totalQty <= 0) { showToast('Insira a quantidade total da receita.', true); return; }
  if (!doseQty  || doseQty  <= 0) { showToast('Insira a quantidade da dose.', true); return; }

  try {
    const payload = {
      nome: nomeReceita,
      quantidadeTotal: Number(totalQty),
      quantidadeDose:  Number(doseQty),
      ingredientes: state.receita.map(item => {
        const entry = {
          nomeAlimento: String(item.nome),
          hcPor100: Number(item.hc100),
          quantidade: Number(item.qty),
          isCatalogado: item.nc === true ? false : true,
        };
        if (item.fonte)        entry.fonte        = item.fonte;
        if (item.alimentoNcId) entry.alimentoNcId = item.alimentoNcId;
        return entry;
      }),
    };

    await Receitas.criar(payload);
    showToast('✓ Receita guardada na base de dados!');
    state.receita = [];
    renderTabela('receita');
    document.getElementById('rec-nome-receita').value = '';
    document.getElementById('rec-total-qty').value    = '';
    document.getElementById('rec-dose-qty').value     = '';
  } catch (err) {
    showToast('Erro ao guardar: ' + err.message, true);
  }
}

// =============================================
// RENDER TABELAS
// =============================================
function renderTabela(contexto) {
  const tbody = document.getElementById((contexto === 'refeicao' ? 'ref' : 'rec') + '-tbody');
  tbody.innerHTML = '';

  state[contexto].forEach((item, i) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="food-name">${escapeHtml(item.nome)}${item.nc ? '<span class="nc-tag">Manual</span>' : ''}</td>
      <td>${item.qty} g</td>
      <td class="hc-value">${item.hc.toFixed(1)} g</td>
      <td><button class="btn-danger" onclick="removerItem('${contexto}', ${i})" title="Remover">✕</button></td>`;
    tbody.appendChild(tr);
  });

  calcularTotais(contexto);
}

function removerItem(contexto, idx) {
  state[contexto].splice(idx, 1);
  renderTabela(contexto);
}

function limparTabela(contexto) {
  state[contexto] = [];
  renderTabela(contexto);
  if (contexto === 'receita') {
    document.getElementById('rec-total-qty').value = '';
    document.getElementById('rec-dose-qty').value  = '';
    document.getElementById('rec-hc-dose').textContent = '0 g';
    document.getElementById('rec-eq-total').textContent = 'EQ: 0.0';
  }
}

// =============================================
// CÁLCULO TOTAIS
// =============================================
const HC_POR_EQ = 15;

function calcularTotais(contexto) {
  const hcTotal = state[contexto].reduce((s, i) => s + i.hc, 0);
  if (contexto === 'refeicao') {
    document.getElementById('ref-hc-total').textContent = hcTotal.toFixed(1) + ' g';
    document.getElementById('ref-eq-total').textContent = 'EQ: ' + (hcTotal / HC_POR_EQ).toFixed(1);
  } else {
    document.getElementById('rec-hc-total').textContent = hcTotal.toFixed(1) + ' g';
    calcularReceita();
  }
}

function calcularReceita() {
  const hcTotal  = state.receita.reduce((s, i) => s + i.hc, 0);
  const totalQty = parseFloat(document.getElementById('rec-total-qty').value) || 0;
  const doseQty  = parseFloat(document.getElementById('rec-dose-qty').value)  || 0;
  const hcDose   = totalQty > 0 ? (hcTotal / totalQty) * doseQty : 0;
  document.getElementById('rec-hc-total').textContent = hcTotal.toFixed(1) + ' g';
  document.getElementById('rec-hc-dose').textContent  = hcDose.toFixed(1) + ' g';
  document.getElementById('rec-eq-total').textContent = 'EQ: ' + (hcDose / HC_POR_EQ).toFixed(1);
}

// =============================================
// LISTA DE ALIMENTOS — API
// =============================================
let listaSearchTimer = null;

async function renderListaAPI() {
  const search = (document.getElementById('lista-search').value || '').trim();
  const grupo  = document.getElementById('lista-grupo').value;
  const tbody  = document.getElementById('lista-tbody');
  tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--text-muted)">A carregar...</td></tr>';

  try {
    const json = await Catalogo.pesquisar(search, grupo, 100);
    tbody.innerHTML = '';
    if (!json.data.length) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--text-muted)">Nenhum alimento encontrado.</td></tr>';
      return;
    }
    json.data.forEach(a => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="food-name">${escapeHtml(a.nome)}</td>
        <td><span class="pill" style="font-size:0.7rem">${escapeHtml(a.grupo)}</span></td>
        <td class="hc-value">${a.hc100} g</td>
        <td style="font-size:0.8rem;color:var(--text-muted)">${a.fonte}</td>`;
      tbody.appendChild(tr);
    });
    const info = document.getElementById('lista-info');
    if (info) info.textContent = `${json.meta.total} alimentos`;
  } catch { filtrarListaLocal(); }
}

function filtrarLista() {
  clearTimeout(listaSearchTimer);
  listaSearchTimer = setTimeout(() => renderListaAPI(), 300);
}

function filtrarListaLocal() {
  const search = (document.getElementById('lista-search').value || '').toLowerCase();
  const grupo  = document.getElementById('lista-grupo').value;
  const tbody  = document.getElementById('lista-tbody');
  const lista  = ALIMENTOS_DB
    .filter(a => (!grupo || a.grupo === grupo) && (!search || a.nome.toLowerCase().includes(search)))
    .sort((a,b) => a.grupo.localeCompare(b.grupo) || a.nome.localeCompare(b.nome));
  tbody.innerHTML = '';
  lista.forEach(a => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="food-name">${escapeHtml(a.nome)}</td>
      <td><span class="pill" style="font-size:0.7rem">${escapeHtml(a.grupo)}</span></td>
      <td class="hc-value">${a.hc} g</td>
      <td style="font-size:0.8rem;color:var(--text-muted)">${a.fonte}</td>`;
    tbody.appendChild(tr);
  });
}

// =============================================
// BASE DE DADOS NC — API
// =============================================
async function carregarBDNC() {
  if (!CONFIG.getToken()) return;

  const search = (document.getElementById('bd-search')?.value || '').trim();
  try {
    const json = await AlimentosNC.listar(search, state.bdNCPage);
    state.bdNC = json.data;
    renderBDNC(json);
  } catch (err) {
    console.warn('Erro ao carregar BD NC:', err.message);
  }
}

function renderBDNC(json) {
  if (!json) return;
  const { data, meta } = json;

  document.getElementById('bd-count').textContent = meta.total;

  const tbody = document.getElementById('bd-tbody');
  const empty = document.getElementById('bd-empty');
  tbody.innerHTML = '';

  if (!data.length) { empty.style.display = 'block'; return; }
  empty.style.display = 'none';

  data.forEach(e => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="food-name">${escapeHtml(e.nome)}</td>
      <td class="hc-value">${parseFloat(e.hcPor100).toFixed(1)} g</td>
      <td style="font-size:0.82rem;color:var(--text-muted)">${escapeHtml(e.fonte || '—')}</td>
      <td style="font-size:0.82rem;color:var(--text-muted)">${new Date(e.createdAt).toLocaleDateString('pt-PT')}</td>
      <td><button class="btn-danger" onclick="eliminarNC('${e.id}')" title="Eliminar">✕</button></td>`;
    tbody.appendChild(tr);
  });
}

async function eliminarNC(id) {
  try {
    await AlimentosNC.eliminar(id);
    showToast('Registo removido da base de dados.');
    await carregarBDNC();
  } catch (err) {
    showToast('Erro ao eliminar: ' + err.message, true);
  }
}

let bdSearchTimer = null;
function filtrarBD() {
  clearTimeout(bdSearchTimer);
  bdSearchTimer = setTimeout(() => carregarBDNC(), 300);
}

async function guardarNaBD() {
  if (!CONFIG.getToken()) { showToast('Define o token JWT primeiro.', true); return; }

  const nome  = document.getElementById('bd-nome').value.trim();
  const hc100 = parseFloat(document.getElementById('bd-hc100').value);
  const fonte = document.getElementById('bd-fonte').value.trim();

  if (!nome)                   { showToast('Insira o nome do alimento.', true); return; }
  if (isNaN(hc100) || hc100 < 0) { showToast('Insira um valor de HC válido.', true); return; }

  try {
    await AlimentosNC.criar({ nome, hcPor100: hc100, fonte: fonte || undefined });
    document.getElementById('bd-nome').value  = '';
    document.getElementById('bd-hc100').value = '';
    document.getElementById('bd-fonte').value = '';
    await carregarBDNC();
    showToast('✓ Alimento guardado na base de dados!');
  } catch (err) {
    showToast('Erro: ' + err.message, true);
  }
}

async function exportarBD() {
  if (!CONFIG.getToken()) { showToast('Define o token JWT primeiro.', true); return; }
  try {
    const json = await AlimentosNC.listar('', 1, 1000);
    if (!json.data.length) { showToast('A base de dados está vazia.', true); return; }
    const csv = 'Nome,HC/100g,Fonte,Data\n' +
      json.data.map(e => `"${e.nome}",${e.hcPor100},"${e.fonte || ''}","${new Date(e.createdAt).toLocaleDateString('pt-PT')}"`).join('\n');
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })),
      download: 'calculadorhc_bd_' + new Date().toISOString().slice(0,10) + '.csv',
    });
    a.click();
    showToast('✓ CSV exportado com sucesso!');
  } catch (err) {
    showToast('Erro ao exportar: ' + err.message, true);
  }
}

// =============================================
// HISTÓRICO
// =============================================
async function carregarHistoricoRefeicoes() {
  if (!CONFIG.getToken()) return;
  try {
    const json = await Refeicoes.listar(1, 20);
    state.historicoRefeicoes = json.data;
    renderHistorico();
  } catch (err) {
    console.warn('Erro ao carregar histórico:', err.message);
  }
}

function renderHistorico() {
  const tbody = document.getElementById('hist-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (!state.historicoRefeicoes.length) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;color:var(--text-muted)">Nenhuma refeição guardada ainda.</td></tr>';
    return;
  }
  state.historicoRefeicoes.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="food-name">${escapeHtml(r.nome || '—')}</td>
      <td>${new Date(r.data).toLocaleDateString('pt-PT')}</td>
      <td class="hc-value">${parseFloat(r.hcTotal).toFixed(1)} g</td>
      <td>${parseFloat(r.equivalencias).toFixed(1)} EQ</td>
      <td><button class="btn-danger" onclick="eliminarRefeicao('${r.id}')" title="Eliminar">✕</button></td>`;
    tbody.appendChild(tr);
  });
}

async function eliminarRefeicao(id) {
  try {
    await Refeicoes.eliminar(id);
    showToast('Refeição eliminada.');
    await carregarHistoricoRefeicoes();
  } catch (err) {
    showToast('Erro: ' + err.message, true);
  }
}

// =============================================
// RECEITAS GUARDADAS
// =============================================
async function carregarReceitasGuardadas() {
  if (!CONFIG.getToken()) return;
  try {
    const json = await Receitas.listar(1, 50);
    state.historicoReceitas = json.data;
    renderReceitasGuardadas(json.meta.total);
  } catch (err) {
    console.warn('Erro ao carregar receitas:', err.message);
  }
}

function renderReceitasGuardadas(total) {
  const tbody = document.getElementById('rg-tbody');
  const count = document.getElementById('rg-count');
  if (!tbody) return;
  if (count) count.textContent = total ?? state.historicoReceitas.length;
  tbody.innerHTML = '';
  if (!state.historicoReceitas.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;color:var(--text-muted)">Nenhuma receita guardada ainda.</td></tr>';
    return;
  }
  state.historicoReceitas.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="food-name">${escapeHtml(r.nome || '—')}</td>
      <td>${new Date(r.createdAt).toLocaleDateString('pt-PT')}</td>
      <td class="hc-value">${parseFloat(r.hcTotal).toFixed(1)} g</td>
      <td class="hc-value">${parseFloat(r.hcPorDose).toFixed(1)} g</td>
      <td>${parseFloat(r.quantidadeDose).toFixed(0)} g</td>
      <td>${parseFloat(r.equivalencias).toFixed(1)} EQ</td>
      <td><button class="btn-danger" onclick="eliminarReceitaGuardada('${r.id}')" title="Eliminar">✕</button></td>`;
    tbody.appendChild(tr);
  });
}

async function eliminarReceitaGuardada(id) {
  try {
    await Receitas.eliminar(id);
    showToast('Receita eliminada.');
    await carregarReceitasGuardadas();
  } catch (err) {
    showToast('Erro: ' + err.message, true);
  }
}

// =============================================
// UTILITÁRIOS
// =============================================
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
