import { NextResponse, type NextRequest } from "next/server";

/**
 * The lock on the private test link. Testers open /?key=CODE once, and a cookie remembers them.
 * The code is the TEST_KEY setting on the host, never in this repository, which is public.
 * On this computer there is no TEST_KEY, so nothing is locked. On Vercel a missing one locks everything,
 * because the test build carries NCERT's chapter text.
 */
const COOKIE = "curio-test";

export function proxy(request: NextRequest) {
  const code = process.env.TEST_KEY;
  if (!code && !process.env.VERCEL) return NextResponse.next();

  const given = request.nextUrl.searchParams.get("key");
  if (code && given?.trim() === code) {
    const clean = request.nextUrl.clone();
    clean.searchParams.delete("key");
    const response = NextResponse.redirect(clean);
    response.cookies.set(COOKIE, code, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60 });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (code && request.cookies.get(COOKIE)?.value === code) return NextResponse.next();
  return new NextResponse(locked(given !== null), { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" } });
}

// Pictures, voices, fonts and code stay open: they hold no textbook text. Every page and the story text are locked.
export const config = { matcher: ["/((?!_next/static|_next/image|game/|landing/|fonts/|icon.svg|favicon.ico).*)"] };

const locked = (wrong: boolean) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Curio: private test</title>
<style>
body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#0d0c11;color:#b9b2a6;font:1.05rem/1.6 Georgia,serif}
main{max-width:26rem;padding:1.5rem}h1{margin:0;color:#f6efe1;font-size:2.2rem;line-height:1.1;font-weight:400}
label{display:block;color:#f2ead9}input{box-sizing:border-box;width:100%;margin:.4rem 0 1rem;padding:.7rem;border:1px solid #6b6458;border-radius:4px;background:#1a1820;color:#f6efe1;font:inherit}
button{padding:.7rem 1.4rem;border:0;border-radius:4px;background:#e3a048;color:#1c1408;font:inherit;font-weight:700;cursor:pointer}:focus-visible{outline:2px solid #f3c98a;outline-offset:3px}.no{color:#f0a08c}
</style></head>
<body><main><h1>Curio is in private testing</h1>
<p>Open the full link you were sent, or type the code from it.</p>
${wrong ? '<p class="no" role="alert">That code isn’t right. Check it and try again.</p>' : ""}
<form method="get"><label for="key">Test code</label><input id="key" name="key" required autocomplete="off" autocapitalize="none" spellcheck="false"><button>Open Curio</button></form>
</main></body></html>`;
