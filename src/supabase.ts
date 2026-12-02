import { createClient } from '@supabase/supabase-js';

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const clave: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = url && clave ? createClient(url, clave) : undefined;