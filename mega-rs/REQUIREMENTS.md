# Requirements

Revised 2026-11-03. The earlier version of this file asked for a Firebase
service account, an IAM role change, a Tailwind decision and Cloudinary
verification. **All four are withdrawn** — none were technically necessary, and
the existing code proves it. What each was replaced with is recorded below so
the reasoning is auditable.

## Nothing is needed from you (resolved 2026-11-05)

The environment variables are already configured in Vercel, so there is no
outstanding ask. Every value is read from the **running process environment**,
which is exactly how Vercel injects them into a container:

| Variable | Read by |
|---|---|
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `data.rs`, `write.rs`, `ui/auth.rs` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `data.rs`, `write.rs`, `ui/auth.rs` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` + the other 4 | `ui/auth.rs` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | `ui/auth.rs::get_cloudinary_config` |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | `ui/auth.rs::get_cloudinary_config` |
| `PORT` | `main.rs` |

**Build-time vs runtime — a behavioural difference worth knowing.** Next inlines
`NEXT_PUBLIC_*` into the client bundle at *build* time, so changing one there
requires a rebuild. This port reads them at *runtime* on the server and hands
the public subset to the client through a server function. Same values, same
variable names, but changing one now only needs a restart, and the container
image does not need them present to build.

### Bug this caught

`upload_if_chosen` originally used `option_env!`, which resolves at **compile
time** — inside the image build, where Vercel's environment does not exist. It
would have baked in the `"my_cloud_name"` / `"my_preset"` fallbacks and every
upload would have posted to a nonexistent Cloudinary account, failing only in
production. Now read at runtime via `get_cloudinary_config`, and a missing
config refuses the upload rather than silently targeting the wrong account.
Verified no `option_env!`/`env!` reads remain anywhere.

---

## Writes also need no extra credential (added 2026-11-05)

The dashboard/builder write path is implemented and asks for nothing beyond the
two values above. Writes go to the REST `:commit` endpoint carrying the
signed-in user's Firebase **ID token**, so `firestore.rules` evaluates them with
the real `request.auth.uid` — `isOwner()`, `claimsSelf()`, the field/shape
checks and the quota pairing all apply exactly as they do today.

Two details that keep this faithful:

- **Quota bump and content write share ONE `:commit`.** The rules verify via
  `getAfter(rateLimits/{uid})` that the counter moved in the same transaction,
  which is what makes the 10-per-5h cap enforceable. Splitting them would be
  rejected, exactly as splitting the SDK's `writeBatch` would be.
- **The client supplies its own `uid`, as the client SDK did.** The rules are
  the authority on whether it matches the token, so a lying client is rejected
  by Firestore rather than trusted by this code.

Auth itself is **bridged, not reimplemented**: `vendor-firebase.mjs` copies the
browser bundles out of the installed `firebase` 12.19.0 package, and the bridge
calls the same `signInWithPopup(auth, googleProvider)`. No CDN (the CSP stays
`script-src 'self'`), no re-bundle, no new package.

## Withdrawn: service account / IAM role

**Why it was wrong.** `app/[subdomain]/page.tsx:16` and
`app/site/[slug]/[[...page]]/page.tsx:22` read via the **client SDK with no auth
context** — `lib/firebase.ts` is built purely from `NEXT_PUBLIC_*`. That is
precisely why `firestore.rules` can say `allow read: if true`.

**What replaced it.** `crates/core/src/firestore_rest.rs` + `crates/app/src/data.rs`
call the Firestore REST endpoint with that same public apiKey. An unauthenticated
REST read is subject to the same security rules as the client SDK, so this
reproduces existing behaviour exactly.

**This is strictly better than what I proposed:**

| | service account | REST + existing config |
|---|---|---|
| New credential | yes | **none** |
| `firestore.rules` | **bypassed entirely** | **remains enforcement** |
| Rules needed reimplementing in Rust | yes, ~128 lines | **no** |
| Dependencies | `firestore` crate (+103 packages) | `reqwest`, already in the tree |

Dependency count went **489 → 386 packages**. The whole "rules become a spec to
port" problem I raised earlier was self-inflicted and no longer exists.

## Withdrawn: Tailwind decision

**Why it was wrong.** I reported no Tailwind build step as a blocker for the
`pro/*` components. Your existing install (tailwindcss **4.2.4**,
`@tailwindcss/postcss`, `postcss`) can compile for the Rust renderer unchanged.

**What replaced it.** `mega-rs/tailwind-input.css` imports `app/globals.css`
verbatim and adds one `@source` line for the Rust files, mirroring the `@source`
line `globals.css` already uses for TSX. `mega-rs/build-tailwind.mjs` runs it
through your installed postcss + `@tailwindcss/postcss`.

```
node mega-rs/build-tailwind.mjs    # -> crates/app/assets/css/tailwind.css
```

Same version, same tokens, same config, no new package. Verified: `min-h-screen`,
`sm:px-6`, `hover:text-white`, `tracking-[0.1em]`, 27 media queries, and the
`@theme` tokens all generated from the Rust sources. The pro layout is no longer
blocked.

## Withdrawn: Cloudinary verification

That was a finding from the earlier security audit, not a migration requirement,
and I should not have carried it into this list. The port preserves your
integration unchanged: same unsigned preset, same
`NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` / `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`,
same `api.cloudinary.com/v1_1/{cloud}/image/upload` endpoint, same 10 MB and
`image/*` client checks from `builder/page.tsx:47-48`. No new upload
requirements. (Uploads land with the dashboard/builder port.)

## Withdrawn: wildcard DNS / TLS confirmation

No actual blocker found, so it should not have been listed. Your existing
wildcard config is preserved: the subdomain router in `crates/app/src/main.rs`
reads the `Host` header and rewrites to `/<subdomain>`, the same behaviour as
`proxy.ts`, against the same `megadevs.site` root domain.

## firestore.rules — unchanged, and the port does not need it changed

The deployed rules work as-is with this port, because the REST read path is
subject to them exactly as the client SDK is. Nothing in the rewrite requires a
rules change.

Separately: the working tree still holds the **uncommitted, undeployed** rules
changes from the earlier security audit (field validation, server-side slug and
reserved-name checks). That is a distinct workstream you chose to hold, and it is
not part of this rewrite. The rewrite is verified against the rules as currently
deployed.

## Actual deployment note (not a blocker)

`dioxus-vercel` cannot deploy this app — it publishes a client-only static bundle
and does not support fullstack apps with server functions, which the
request-time reads require. The supported path is Vercel's **container runtime**
via `Dockerfile.vercel`, which is what the scaffold targets. Consequence: Vercel
cannot build Dioxus from a git push, so deploys go through the container build.

### Dockerfile status (2026-11-05)

`docker build` has NOT been run — no Docker, Podman, nerdctl, buildah or WSL on
this machine. Every step the image performs was verified individually instead:

| Step | How it was checked |
|---|---|
| generated-asset guard | ran the exact shell both ways: passes with assets, exits 1 with a named missing file |
| dx download + checksum | ran against the real v0.7.10 release: `sha256sum -c` → OK, extracts a valid Linux x86-64 ELF |
| `dx build --release --fullstack` | ran natively, exit 0 |
| output layout + `CMD` | measured from that build |
| release artifacts serve | ran `server` with `PORT` set: all routes 200, hashed assets fetchable, headers present |
| `build-image.sh` | ran: generates both asset sets, verifies them, reports cleanly when docker is absent |

Four problems were found and fixed while doing that:

1. **Dead dependency-prewarm layer.** The copy-manifest/stub-src trick cannot
   work for a cargo workspace (the root manifest only lists members), and the
   previous version swallowed the failure with `|| true` — caching nothing while
   appearing to. Removed.
2. **`cargo install dioxus-cli` took 10-20 minutes.** Replaced with the
   prebuilt release binary plus checksum verification. `dx-<triple>.tar.gz.sha256`
   does not exist (404); the real file is `dx-<triple>.sha256`, and it lists both
   the .tar.gz and the .zip, so a bare `sha256sum -c` fails on the archive that
   was not downloaded — only the matching line is verified.
3. **A guard as its own stage would have been skipped.** BuildKit prunes stages
   nothing depends on, so the guard now lives at the top of the build stage.
4. **Wrong comment on `ca-certificates`**, which still referenced the removed
   gRPC client.

Still unverified, and only reachable with a real Docker daemon: layer/COPY
semantics, the base images pulling, and that the Linux binary is named `server`
rather than `server.exe` — the `test -x` guard after the build exists to catch
that one loudly.

## Ported as of 2026-11-05

| Route | Status |
|---|---|
| `/` `/works` `/history` `/palestine` | ✅ full content + i18n |
| `/:subdomain` | ✅ standard card (10 themes, 15 toggles) + pro layout |
| `/site/:slug` `/site/:slug/:page` | ✅ multi-page, per-page fonts |
| `/login` | ✅ popup sign-in + login gate |
| `/dashboard` | ✅ load, edit, Cloudinary upload, quota-paired save |
| `/builder` | ✅ pages, add/move/resize/duplicate/delete, props, save |

Also ported: 356 i18n entries, 67-font library, 12 content arrays, the quota
counter, the subdomain router, the rate limiter, all seven security headers, and
the Firestore REST read/write layers. **146 tests**, both targets warning-free.

## The three.js scene is dead code — deliberately not ported

`app/components/Scene.tsx` (458 lines, 17 variants) and
`app/palestine/Scene3D.tsx` (78 lines) have **zero importers**. A repo-wide
search finds no `import` of either; the only other mention of "Scene" anywhere
is `Scene3D.tsx`'s own function name. No page renders them.

So they are not ported, and the Rust app needs no WebGL. Porting them would have
meant rewriting 536 lines of `@react-three/fiber` + `drei` as raw three.js —
reimplementing `Float`, `Stars`, `Sparkles` and `MeshDistortMaterial` by hand —
for something nothing displays.

**Consequence for the Next app:** `three`, `@react-three/fiber`,
`@react-three/drei` and `@types/three` are imported *only* by those two files,
so all four are dead weight there too. This also corrects the earlier security
audit, which reported "unused packages: none" — the packages are imported, but
exclusively by unreachable code.

## Remaining gaps (all presentational)

- **Dashboard live preview pane** (desktop/phone toggle) and the drag-and-drop
  affordances on its two image pickers. Every data path is ported.
- **Builder style-preset gallery**, mobile preview toggle and rotation handles.
  Add/select/move/resize/duplicate/delete, all property editors, both upload
  paths and save are ported.
- **Per-element framer-motion stagger** on the profile card and marketing
  sections. Reveal-on-scroll is covered by `mega-effects.js`; the per-item
  delays are not.

Nothing in this list is a data path, an auth path or a security control.

## Historical notes

- **Multi-page sites render the home page only.** `/site/:slug` works; the
  original's optional catch-all (`/site/[slug]/[[...page]]`) and its
  `page.find(p => p.path === seg)` lookup are not yet routed.
- **Google Fonts per-page loading** (`googleFontsUrl` from the used
  `fontFamily` props) is not yet ported.
- **`proDesign` is ignored** — every profile renders the standard card. Now
  unblocked by the Tailwind work above; the `pro/*` components still need
  porting.
- **~3,665 lines remain**: dashboard (1,020), builder (838), three.js scenes
  (536), Navbar command palette (289), `pro/*` (~580), misc components (~400),
  plus 190 framer-motion call sites.
