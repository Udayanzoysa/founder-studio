# Founders Photo Studio Frontends

Two frontends share one API client and run against a separately hosted Django REST Framework backend.

| Project | Workspace root | Framework | Public URL path |
| --- | --- | --- | --- |
| Customer portal | `apps/customer-portal` | Next.js App Router | `/` |
| Staff portal | `apps/admin-portal` | React and Vite | `/admin/` |
| Shared API client | `packages/api-client` | TypeScript | Used by both portals |

## Local development

Use Node.js 22.x and pnpm `12.15.0`. Start Django and its worker in the backend repository first. Both development proxies default to the API on port `8001`.

```powershell
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
pnpm dev:customer
```

Run `pnpm dev:admin` in another terminal. Use [Customer portal](http://customer.localhost:5173/) and [Staff portal](http://admin.localhost:5174/admin/) so each hostname keeps its own cookies. If Django runs elsewhere, set `API_PROXY_TARGET` in the respective portal environment. Set the Django CSRF trusted origins to both local frontend URLs and its `PUBLIC_APP_ORIGIN` to the customer URL for password reset mail.

The customer Studio at `/workspace` lists existing jobs. `/workspace/new` opens an empty editor. Opening a completed edit lets you create a new version of the same original and keep the earlier result in History.
