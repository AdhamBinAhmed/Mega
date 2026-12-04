/* Firebase Auth bridge for the Dioxus client.
 *
 * Uses the vendored firebase 12.19.0 browser bundles (see vendor-firebase.mjs),
 * i.e. the same SDK and the same `signInWithPopup` + `GoogleAuthProvider` flow
 * as `app/login/page.tsx:46` and `lib/firebase.ts`. Auth is not reimplemented —
 * only bridged, because WASM cannot drive the popup flow itself.
 *
 * Loaded as a module from the app's own origin, so `script-src 'self'` is
 * satisfied without relaxing the CSP.
 *
 * WHY THE SDK URLS ARE PASSED IN. `dx` content-hashes asset filenames
 * (firebase-auth.js -> firebase-auth-dxh<hash>.js), so a static
 * `import "./firebase-app.js"` would 404 in a real build. Rust knows the hashed
 * URLs from `asset!()` and hands them over, so the SDK is loaded by dynamic
 * import against the actual emitted paths.
 *
 * The ID token this returns is what the Rust side sends as
 * `Authorization: Bearer …` on Firestore writes, which is what keeps
 * firestore.rules enforcing (request.auth.uid is the signed-in user).
 */

let sdk = null;
let auth = null;
let provider = null;
/** Resolves once the first onAuthStateChanged has fired, so callers never race it. */
let ready = null;

/** Load the SDK once, from the hashed URLs Rust supplies. */
async function loadSdk(urls) {
  if (sdk) return sdk;
  const appMod = await import(urls.app);
  const authMod = await import(urls.auth);
  sdk = { ...appMod, ...authMod };
  return sdk;
}

async function ensure(config, urls) {
  const s = await loadSdk(urls);
  if (auth) return;
  // Mirrors lib/firebase.ts: reuse the existing app instance rather than
  // initializing twice (which throws under hot reload).
  const app = s.getApps().length > 0 ? s.getApp() : s.initializeApp(config);
  auth = s.getAuth(app);
  provider = new s.GoogleAuthProvider();
  ready = new Promise((resolve) => {
    const stop = s.onAuthStateChanged(auth, () => {
      stop();
      resolve();
    });
  });
}

function shape(user, idToken) {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: user.displayName || "",
    idToken: idToken || "",
  };
}

window.megaAuth = {
  /** The signed-in user after the initial auth state resolves, or null. */
  async current(config, urls) {
    await ensure(config, urls);
    await ready;
    const user = auth.currentUser;
    if (!user) return null;
    return shape(user, await user.getIdToken());
  },

  /** `signInWithPopup(auth, googleProvider)` — identical to the original. */
  async signIn(config, urls) {
    await ensure(config, urls);
    try {
      const res = await sdk.signInWithPopup(auth, provider);
      return { ok: true, user: shape(res.user, await res.user.getIdToken()) };
    } catch (e) {
      // Surface the Firebase error code; the original showed err.message.
      return { ok: false, error: (e && (e.code || e.message)) || "sign-in failed" };
    }
  },

  /** `signOut(auth)` — the dashboard's Sign Out button. */
  async signOut(config, urls) {
    await ensure(config, urls);
    await sdk.signOut(auth);
    return true;
  },

  /** A fresh token for a write. `force` bypasses the SDK's own cache. */
  async token(config, urls, force) {
    await ensure(config, urls);
    await ready;
    const user = auth.currentUser;
    if (!user) return "";
    return await user.getIdToken(!!force);
  },
};
