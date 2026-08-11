import { createBrowserClient } from "@supabase/ssr";
import { supabaseUrl, supabasePublishableKey } from "@/lib/supabase/env";

export function createClient() {
  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}
