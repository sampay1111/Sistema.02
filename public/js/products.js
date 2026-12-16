/* API online de produtos. O app legado ainda usa localStorage até a etapa de migração da interface. */
window.pmProducts = {
  async list(organizationId) { return this.request('GET', `/api/products?organization_id=${encodeURIComponent(organizationId)}`); },
  async create(product) { return this.request('POST', '/api/products', product); },
  async update(id, changes) { return this.request('PATCH', `/api/products/${encodeURIComponent(id)}`, changes); },
  async remove(id, organizationId) { return this.request('DELETE', `/api/products/${encodeURIComponent(id)}?organization_id=${encodeURIComponent(organizationId)}`); },
  async request(method, url, body) {
    const session = await window.pmAuth.session();
    if (!session?.access_token) throw new Error('Entre na conta online para sincronizar os produtos.');
    const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: body ? JSON.stringify(body) : undefined });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'Falha ao acessar produtos.');
    return result;
  }
};