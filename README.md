# Founders Photo Studio Frontends

Two frontends share one API client and run against a separately hosted Django REST Framework backend.

| Project | Workspace root | Framework | Public URL path |
| --- | --- | --- | --- |
| Customer portal | `apps/customer-portal` | Next.js App Router | `/` |
| Staff portal | `apps/admin-portal` | React and Vite | `/admin/` |
| Shared API client | `packages/api-client` | TypeScript | Used by both portals |

## Local development

Use Node.js 22 or later and pnpm `12.15.0`. Start Django and its worker in the backend repository first. Both development proxies default to the API on port `8001`.

```powershell
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm dev:customer
```

Run `pnpm dev:admin` in another terminal. Use [Customer portal](http://customer.localhost:5173/) and [Staff portal](http://admin.localhost:5174/admin/) so each hostname keeps its own cookies. If Django runs elsewhere, set `API_PROXY_TARGET` in the respective portal environment. Set the Django CSRF trusted origins to both local frontend URLs and its `PUBLIC_APP_ORIGIN` to the customer URL for password reset mail.

The customer Studio at `/workspace` lists existing jobs. `/workspace/new` opens an empty editor. Opening a completed edit lets you create a new version of the same original and keep the earlier result in History.

## Vercel deployment

Import [`Udayanzoysa/founder-studio`](https://github.com/Udayanzoysa/founder-studio) as **two Vercel projects** from the same branch.

| Vercel project | Root Directory | Framework Preset | Entry route |
| --- | --- | --- | --- |
| `founder-studio-customer` | `apps/customer-portal` | Next.js | `/` |
| `founder-studio-admin` | `apps/admin-portal` | Vite | `/admin/` |

Use Node.js `22.x` and set `ENABLE_EXPERIMENTAL_COREPACK=1` in each project so both use the pnpm version pinned at the workspace root. Keep the framework's default install and build settings. Enable **Include source files outside of the Root Directory** for the shared client and lockfile, and keep **Automatically expose System Environment Variables** enabled. The staff project builds to `dist`. [Vercel monorepos](https://vercel.com/docs/monorepos) · [Package managers](https://vercel.com/docs/package-managers) · [System environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)

### First deployment

Deploy without `API_PROXY_TARGET` while the Contabo backend is being prepared. The customer landing, sign-in and registration routes and the staff sign-in route are available to review. The account pages indicate when the Studio API is pending. The customer sitemap uses the Vercel production domain by default. Optionally set `APP_ORIGIN` on the customer project to its canonical HTTPS domain.

### Connect Django on Contabo

Set `API_PROXY_TARGET` in both Vercel projects to the same bare Contabo API HTTPS origin, such as `https://api.example.com`, and redeploy both projects. Set `APP_ORIGIN` in the customer project if you assigned a custom canonical domain. The same-origin `/api/v1/` rewrites preserve portal-scoped cookies and keep API responses out of the Vercel CDN cache. The staff project's `vercel.ts` handles the admin SPA routes and Vite assets. [Vercel external rewrites](https://vercel.com/docs/routing/rewrites) · [Programmatic Vercel configuration](https://vercel.com/docs/project-configuration/vercel-ts)

Configure Django with `DJANGO_DEBUG=0` and serve it over HTTPS behind its trusted proxy. Set `DJANGO_CSRF_TRUSTED_ORIGINS` to the exact customer and staff HTTPS origins, `DJANGO_ALLOWED_HOSTS` to the API hostname and `PUBLIC_APP_ORIGIN` to the HTTPS customer origin. Use host-only session and CSRF cookies. Add explicit preview origins only when authorizing those preview deployments.

The customer Next.js config suppresses development access logs for password-reset paths. Vercel and any external gateway control their own request logs. Redact or exclude reset paths in exported request logs before enabling them for real users.

After connecting Django, verify each portal's `/api/v1/auth/session/` response, the customer sign-in and registration redirects to `/dashboard`, and the independent staff sign-in. Then verify a private preview, a synthetic upload and a top-up review. Reload a staff detail URL directly to check SPA routing.
