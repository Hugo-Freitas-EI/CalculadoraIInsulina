// frontend/config.js
// ─────────────────────────────────────────────────────────
// CONFIGURAÇÃO MANUAL DO TOKEN JWT
//
// 1. Faz login na API:
//    POST http://localhost:3000/api/auth/login
//    Body: { "email": "admin@calculadorhc.pt", "password": "admin123" }
//
// 2. Copia o token da resposta e cola aqui em baixo
// ─────────────────────────────────────────────────────────

const CONFIG = {
  API_BASE: 'https://calculadoraiinsulina.onrender.com/api',

  // Cola o teu token JWT aqui:
  TOKEN: '',

  // Guarda o token no localStorage para persistir entre sessões
  getToken() {
    return this.TOKEN || localStorage.getItem('hc_token') || '';
  },

  setToken(token) {
    this.TOKEN = token;
    localStorage.setItem('hc_token', token);
  },

  clearToken() {
    this.TOKEN = '';
    localStorage.removeItem('hc_token');
  },

  // Headers padrão para todos os pedidos autenticados
  authHeaders() {
    const token = this.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    };
  },
};
