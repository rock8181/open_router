// Supabase Auth + 데이터 저장 헬퍼
(function () {
  const cfg = window.SUPABASE_CONFIG;
  if (!cfg || !window.supabase) {
    console.error('[auth] Supabase config 또는 SDK 로드 실패');
    return;
  }

  const client = window.supabase.createClient(cfg.url, cfg.publishableKey);
  window.sb = client;

  const api = {
    client,

    async signUp(email, password, username) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { data: { username: username || email.split('@')[0] } }
      });
      if (error) throw error;
      return data;
    },

    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    },

    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },

    async getUser() {
      const { data } = await client.auth.getUser();
      return data.user;
    },

    onAuthChange(cb) {
      return client.auth.onAuthStateChange((_event, session) => cb(session));
    },

    async addNote(title, content) {
      const { data: { user } } = await client.auth.getUser();
      if (!user) throw new Error('로그인이 필요합니다.');
      const { error } = await client.from('notes').insert({ user_id: user.id, title, content });
      if (error) throw error;
    },

    async listNotes() {
      const { data, error } = await client.from('notes').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },

    async deleteNote(id) {
      const { error } = await client.from('notes').delete().eq('id', id);
      if (error) throw error;
    },

    async updateProfile(username) {
      const { data: { user } } = await client.auth.getUser();
      if (!user) throw new Error('로그인이 필요합니다.');
      const { error } = await client.from('profiles').update({ username, updated_at: new Date().toISOString() }).eq('id', user.id);
      if (error) throw error;
    }
  };

  window.authAPI = api;
})();