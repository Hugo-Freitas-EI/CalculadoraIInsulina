// frontend/auth.js
// Gestão de autenticação — login, registo, logout

const Auth = {
  // ─── Estado ───────────────────────────────────
  isLoggedIn() {
    return !!CONFIG.getToken();
  },

  getUser() {
    try {
      const token = CONFIG.getToken();
      if (!token) return null;
      // Decode payload JWT (sem verificar assinatura — só para UI)
      const payload = JSON.parse(atob(token.split('.')[1]));
      // Verificar se expirou
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        CONFIG.clearToken();
        return null;
      }
      return payload;
    } catch { return null; }
  },

  // ─── Login ────────────────────────────────────
  async login(email, password) {
    const res = await fetch(`${CONFIG.API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Erro ao fazer login.');
    CONFIG.setToken(json.token);
    return json.user;
  },

  // ─── Registo ──────────────────────────────────
  async register(name, email, password) {
    const res = await fetch(`${CONFIG.API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Erro ao registar.');
    CONFIG.setToken(json.token);
    return json.user;
  },

  // ─── Logout ───────────────────────────────────
  logout() {
    CONFIG.clearToken();
    updateNavUser(null);
    recarregarDados();
  },
};

// ─── Modal de Auth ────────────────────────────
function showAuthModal(mode = 'login') {
  document.getElementById('auth-modal').classList.add('open');
  setAuthMode(mode);
}

function hideAuthModal() {
  document.getElementById('auth-modal').classList.remove('open');
}

function setAuthMode(mode) {
  const isLogin = mode === 'login';
  document.getElementById('auth-modal-title').textContent    = isLogin ? 'Entrar' : 'Criar Conta';
  document.getElementById('auth-submit-btn').textContent     = isLogin ? 'Entrar' : 'Criar Conta';
  document.getElementById('auth-switch-text').textContent    = isLogin ? 'Não tens conta?' : 'Já tens conta?';
  document.getElementById('auth-switch-link').textContent    = isLogin ? 'Regista-te' : 'Entra aqui';
  document.getElementById('auth-name-group').style.display   = isLogin ? 'none' : 'flex';
  document.getElementById('auth-modal').dataset.mode         = mode;
  document.getElementById('auth-error').textContent          = '';
}

function toggleAuthMode() {
  const current = document.getElementById('auth-modal').dataset.mode;
  setAuthMode(current === 'login' ? 'register' : 'login');
}

async function submitAuth() {
  const mode     = document.getElementById('auth-modal').dataset.mode;
  const name     = document.getElementById('auth-name').value.trim();
  const email    = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const btn      = document.getElementById('auth-submit-btn');
  const errorEl  = document.getElementById('auth-error');

  errorEl.textContent = '';

  if (!email || !password) { errorEl.textContent = 'Preenche todos os campos.'; return; }
  if (mode === 'register' && !name) { errorEl.textContent = 'Insere o teu nome.'; return; }
  if (password.length < 6) { errorEl.textContent = 'A password deve ter pelo menos 6 caracteres.'; return; }

  btn.disabled = true;
  btn.textContent = mode === 'login' ? 'A entrar...' : 'A criar conta...';

  try {
    let user;
    if (mode === 'login') {
      user = await Auth.login(email, password);
    } else {
      user = await Auth.register(name, email, password);
    }

    hideAuthModal();
    updateNavUser(user);
    showToast(`✓ Bem-vindo, ${user.name}!`);

    // Carregar dados do utilizador
    await recarregarDados();

  } catch (err) {
    errorEl.textContent = err.message;
  } finally {
    btn.disabled = false;
    btn.textContent = mode === 'login' ? 'Entrar' : 'Criar Conta';
  }
}

// Recarrega os dados visíveis depois de entrar ou sair
async function recarregarDados() {
  await carregarBDNC();
  await carregarHistoricoRefeicoes();
  await carregarReceitasGuardadas();
  await carregarProdutos();
  if (document.getElementById('tab-lista').classList.contains('active')) renderListaAPI();
}

// ─── UI do utilizador na navbar ───────────────
function updateNavUser(user) {
  const navUser = document.getElementById('nav-user');
  if (!navUser) return;

  if (user) {
    navUser.innerHTML = `
      <span class="nav-user-name">${escapeHtml(user.name || user.email)}</span>
      <button class="btn-logout" onclick="Auth.logout()">Sair</button>`;
  } else {
    navUser.innerHTML = `
      <button class="btn-nav-login" onclick="showAuthModal('login')">Entrar</button>`;
  }
}

// ─── Inicialização ────────────────────────────
function initAuth() {
  const user = Auth.getUser();
  updateNavUser(user);

  // Fechar modal ao clicar no overlay
  document.getElementById('auth-modal').addEventListener('click', e => {
    if (e.target === document.getElementById('auth-modal')) hideAuthModal();
  });

  // Submeter com Enter
  document.getElementById('auth-password').addEventListener('keydown', e => {
    if (e.key === 'Enter') submitAuth();
  });
}
