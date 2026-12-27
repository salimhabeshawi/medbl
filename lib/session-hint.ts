/** The cookie that @supabase/ssr sets after sign-in. */
export const SESSION_COOKIE = /(?:^|; )sb-[\w-]+-auth-token(?:\.0)?=/;

/**
 * Runs in <head>, so the sign-in links never flash for signed-in readers. Kept
 * out of the client component: the server cannot read a value exported there.
 */
export const SESSION_HINT_SCRIPT = `if(${SESSION_COOKIE}.test(document.cookie))document.documentElement.classList.add('has-session');`;
