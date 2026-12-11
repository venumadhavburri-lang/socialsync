import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.https://ctlafzoqjcwxvvcxchjr.supabase.co!;
const supabaseKey = process.env.sb_publishable_fB3gz1c8RakbWwartRwT9Q_ZmDGDrHC!;

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
);