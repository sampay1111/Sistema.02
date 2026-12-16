/* Cliente Supabase no navegador.
   A configuração pública é fornecida pelo servidor. Nunca coloque service_role aqui. */
(() => {
  const state = { client: null, ready: null };
  state.ready = (async () => {
    try {
      const response = await fetch('/api/config');
      if (!response.ok) throw new Error('Não foi possível carregar a configuração.');
      const config = await response.json();
      if (!config.supabaseUrl || !config.supabaseAnonKey) return null;
      if (!window.supabase?.createClient) {
        console.warn('Biblioteca Supabase não carregada. A autenticação online ficará indisponível.');
        return null;
      }
      state.client = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
      window.supabaseClient = state.client;
      return state.client;
    } catch (error) {
      console.warn('Supabase ainda não configurado:', error.message);
      return null;
    }
  })();
  window.pmSupabase = state;
})();