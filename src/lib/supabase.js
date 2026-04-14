import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://oilhdfcscweootpdygjh.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9pbGhkZmNzY3dlb290cGR5Z2poIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNzI4MzEsImV4cCI6MjA5MTc0ODgzMX0.mQl0CkYvb9ev1cT8UeHCLJxlOzjKDznFgrLgivJNsak';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
