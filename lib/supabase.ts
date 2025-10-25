// import { createClient } from '@supabase/supabase-js';

// const SUPABASE_URL = 'https://wczlfgkgjemckykxfbaw.supabase.co';
// const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjemxmZ2tnamVtY2t5a3hmYmF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQxMTM0MzksImV4cCI6MjA2OTY4OTQzOX0.yltg8bwntEwgCKV_LVYnWlItMxswImOdIXedX_A_Kq0';

// export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  'https://wczlfgkgjemckykxfbaw.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndjemxmZ2tnamVtY2t5a3hmYmF3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQxMTM0MzksImV4cCI6MjA2OTY4OTQzOX0.yltg8bwntEwgCKV_LVYnWlItMxswImOdIXedX_A_Kq0',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false, // required for React Native
    },
  }
);
