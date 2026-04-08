// frontend/api.js
// Camada de comunicação com a API REST

// ─────────────────────────────────────────────
// UTILITÁRIO BASE
// ─────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const url = CONFIG.API_BASE + path;
  const res = await fetch(url, {
    ...options,
    headers: {
      ...CONFIG.authHeaders(),
      ...(options.headers || {}),
    },
  });

  if (res.status === 204) return null;

  const json = await res.json();

  if (!res.ok) {
    const msg = json?.error || `Erro ${res.status}`;
    throw new Error(msg);
  }

  return json;
}

// ─────────────────────────────────────────────
// CATÁLOGO (público — sem token)
// ─────────────────────────────────────────────
const Catalogo = {
  async grupos() {
    const res = await fetch(`${CONFIG.API_BASE}/catalogo/grupos`);
    return res.json();
  },

  async porGrupo(grupo) {
    const res = await fetch(`${CONFIG.API_BASE}/catalogo/grupo/${encodeURIComponent(grupo)}`);
    return res.json();
  },

  async pesquisar(search, grupo, limit = 100) {
    const params = new URLSearchParams({ limit });
    if (search) params.set('search', search);
    if (grupo)  params.set('grupo', grupo);
    const res = await fetch(`${CONFIG.API_BASE}/catalogo?${params}`);
    return res.json();
  },
};

// ─────────────────────────────────────────────
// ALIMENTOS NÃO CATALOGADOS
// ─────────────────────────────────────────────
const AlimentosNC = {
  listar(search = '', page = 1, limit = 50) {
    const params = new URLSearchParams({ page, limit });
    if (search) params.set('search', search);
    return apiFetch(`/alimentos?${params}`);
  },

  criar(dados) {
    return apiFetch('/alimentos', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  actualizar(id, dados) {
    return apiFetch(`/alimentos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(dados),
    });
  },

  eliminar(id) {
    return apiFetch(`/alimentos/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────
// REFEIÇÕES
// ─────────────────────────────────────────────
const Refeicoes = {
  listar(page = 1, limit = 20) {
    return apiFetch(`/refeicoes?page=${page}&limit=${limit}`);
  },

  obter(id) {
    return apiFetch(`/refeicoes/${id}`);
  },

  criar(dados) {
    return apiFetch('/refeicoes', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  eliminar(id) {
    return apiFetch(`/refeicoes/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────
// RECEITAS
// ─────────────────────────────────────────────
const Receitas = {
  listar(page = 1, limit = 20) {
    return apiFetch(`/receitas?page=${page}&limit=${limit}`);
  },

  obter(id) {
    return apiFetch(`/receitas/${id}`);
  },

  criar(dados) {
    return apiFetch('/receitas', {
      method: 'POST',
      body: JSON.stringify(dados),
    });
  },

  eliminar(id) {
    return apiFetch(`/receitas/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────
// PRODUTOS
// ─────────────────────────────────────────────
const Produtos = {
  listar(search = '', page = 1, limit = 50) {
    const params = new URLSearchParams({ page, limit });
    if (search) params.set('search', search);
    return apiFetch(`/produtos?${params}`);
  },
  criar(dados) {
    return apiFetch('/produtos', { method: 'POST', body: JSON.stringify(dados) });
  },
  actualizar(id, dados) {
    return apiFetch(`/produtos/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
  },
  eliminar(id) {
    return apiFetch(`/produtos/${id}`, { method: 'DELETE' });
  },
};

// ─────────────────────────────────────────────
// PRODUTOS
// ─────────────────────────────────────────────
const Produtos = {
  listar(search = '', page = 1, limit = 50) {
    const params = new URLSearchParams({ page, limit });
    if (search) params.set('search', search);
    return apiFetch(`/produtos?${params}`);
  },
  criar(dados) { return apiFetch('/produtos', { method: 'POST', body: JSON.stringify(dados) }); },
  actualizar(id, dados) { return apiFetch(`/produtos/${id}`, { method: 'PUT', body: JSON.stringify(dados) }); },
  eliminar(id) { return apiFetch(`/produtos/${id}`, { method: 'DELETE' }); },
};
