// Login settings. Fill these two values from Supabase (Project Settings → API) to turn on Kakao and Google login.
// The anon key is meant to be public: what each user may read or write is limited by the database rules (RLS).
// While they are empty, the game runs in guest mode only (save stays on this device).
window.CONFIG = {
  SUPABASE_URL: '',        // e.g. 'https://abcdefgh.supabase.co'
  SUPABASE_ANON_KEY: '',   // the long "anon public" key
};
