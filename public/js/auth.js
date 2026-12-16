/* Funções de autenticação online preparadas para a migração da tela local. */
window.pmAuth = {
  async client() { return window.pmSupabase?.ready || null; },
  async register(email, password, name) {
    const client = await this.client();
    if (!client) throw new Error('Configure o Supabase no servidor antes de criar contas online.');
    const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: name } } });
    if (error) throw error;
    return data;
  },
  async login(email, password) {
    const client = await this.client();
    if (!client) throw new Error('Configure o Supabase no servidor antes de entrar online.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },
  async logout() {
    const client = await this.client();
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
  },
  async createOrganization(name) {
    const client = await this.client();
    if (!client) throw new Error('Configure o Supabase antes de criar uma organização.');
    const { data, error } = await client.rpc('create_organization', { org_name: name });
    if (error) throw error;
    return data;
  },
  async organizations() {
    const client = await this.client();
    if (!client) throw new Error('Configure o Supabase antes de listar organizações.');
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData.user) throw new Error('Entre na conta online.');
    const { data, error } = await client.from('organization_members').select('organization_id, role, organizations(id,name)').eq('user_id', userData.user.id);
    if (error) throw error;
    return data;
  },
  async session() {
    const client = await this.client();
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  }
};