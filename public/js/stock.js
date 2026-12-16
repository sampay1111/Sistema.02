/* API online para movimentações de estoque. A tela atual permanece funcional localmente. */
window.pmStock = {
  async list(organizationId) { return this.request('GET', `/api/movements?organization_id=${encodeURIComponent(organizationId)}`); },
  async create(movement) { return this.request('POST', '/api/movements', movement); },
  async request(method, url, body) {
    const session = await window.pmAuth.session();
    if (!session?.access_token) throw new Error('Entre na conta online para sincronizar o estoque.');
    const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: body ? JSON.stringify(body) : undefined });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Falha ao acessar movimentações.');
    return result;
  }
};