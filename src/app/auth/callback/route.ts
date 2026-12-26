import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE } from "@/lib/i18n";
import { safeNext, supabaseConfig } from "@/lib/supabase";

// Google and magic links both come back here with ?code=…. Exchanging the
// code sets the session cookies, then we send the user where they started.
// The code verifier cookie was set by the browser that started sign-in, so a
// magic link must be opened in that same browser.

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const config = supabaseConfig();

  if (code && config) {
    const cookieStore = await cookies();
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        },
      },
    });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  const back = new URL(`/${DEFAULT_LOCALE}/sign-in`, origin);
  back.searchParams.set("error", "callback");
  back.searchParams.set("next", next);
  return NextResponse.redirect(back);
}
