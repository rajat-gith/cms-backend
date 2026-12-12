# Public API

Read-only endpoints that let external clients (portfolio sites, bots, the AI copilot service) fetch a user's profile data using an API key and secret instead of a login token.

All data returned belongs to the user who owns the API credential.

## Authentication

Create an API key from the dashboard (`POST /api-credentials`). The secret is shown **once**, at creation. A user can have at most 2 active keys.

Send both values as request headers:

| Header | Description |
| --- | --- |
| `X-API-Key` | The API key |
| `X-API-Secret` | The secret returned when the key was created |

```bash
curl https://<host>/public/skill \
  -H "X-API-Key: <api-key>" \
  -H "X-API-Secret: <api-secret>"
```

Keys can be disabled or deleted from the dashboard. A disabled key stops working once the server-side cache entry expires (up to 1 hour).

## Rate limiting

Fixed window **per API key**. Defaults are **30 requests per 60 seconds**, configurable with `PUBLIC_RATE_LIMIT_MAX_REQUESTS` and `PUBLIC_RATE_LIMIT_WINDOW_SECONDS`.

All callers using the same key share one budget. A website that calls the API from the browser shares it across every visitor (a full portfolio page load makes about 13 requests), so raise the limit for keys used that way.

Every response includes:

| Header | Meaning |
| --- | --- |
| `X-RateLimit-Limit` | Requests allowed per window |
| `X-RateLimit-Remaining` | Requests left in the current window |
| `Retry-After` | Seconds to wait (only on `429`) |

## Endpoints

### Single-segment: `GET /public/:entity`

| Path | Returns |
| --- | --- |
| `/public/profile` | The user's profile |
| `/public/education` | Education entries |
| `/public/experience` | Work experience entries |
| `/public/project` | Projects |
| `/public/skill` | Skills |
| `/public/certification` | Certifications |
| `/public/blog` | Blogs |
| `/public/socialProfile` | Social profiles |

Entity names are **singular** and case-sensitive (`socialProfile`, not `socialprofile`).

### Two-segment: `GET /public/:module/:entity`

Used for the "extra" sections, which live under the `extra` module.

| Path | Returns |
| --- | --- |
| `/public/extra/interests` | Interests |
| `/public/extra/languages` | Languages |
| `/public/extra/volunteering` | Volunteering |
| `/public/extra/extracurricular` | Extracurricular activities |
| `/public/extra/award-honors` | Award and honors |

Here the entity names are **plural**, except `volunteering` and `extracurricular`. The singular forms `interest`, `language` and `award-honor` (as shown on the dashboard's Integration page) are accepted as aliases. `extra/awardHonors` is also accepted, since it was the only award path that worked before the allowlist.

Only the paths listed above are served. They are defined in an explicit allowlist (`PUBLIC_ENTITIES` in `src/modules/public/public.controller.js`); any other path returns `400`.

## Response format

Success (`200`):

```json
{
  "data": [ ... ]
}
```

`/public/profile` returns a single object in `data`; every other endpoint returns an array.

## Errors

| Status | When | Body |
| --- | --- | --- |
| `400` | Valid credentials but no entity in the path (`GET /public`) | `{ "message": "Missing entity. Use /public/:entity or /public/:module/:entity" }` |
| `400` | Valid credentials but a path not in the allowlist | `{ "message": "Unknown entity: <path>" }` |
| `401` | Missing `X-API-Key` / `X-API-Secret` | `{ "message": "Missing X-API-Key or X-API-Secret in headers" }` |
| `401` | Unknown key, wrong secret, or user no longer exists | `{ "message": "Invalid API key" }`, `"Invalid API secret"` or `"User not found"` |
| `429` | Rate limit exceeded | `{ "message": "Too many requests...", "retryAfterSeconds": 12 }` |
| `500` | Server error | `{ "message": "Failed to fetch <entity> data", "error": "..." }` |

## CORS

Browser clients must be on an allowed origin: `FRONTEND_DEV_URL`, `FRONTEND_DEPLOYED_URL`, or any origin listed in `CORS_ALLOWED_ORIGINS` (comma-separated, e.g. `https://my-portfolio.com,http://localhost:5173`). Server-side clients (no `Origin` header) are not affected.

## Health endpoints

Unauthenticated, intended for load balancers and uptime monitors.

| Path | Purpose | Status codes |
| --- | --- | --- |
| `GET /health` | Full check: database and Redis status, plus system metrics | `200` healthy, `503` database down, `500` check failed |
| `GET /health/liveness` | Process is running | `200` |
| `GET /health/readiness` | Ready to serve traffic (database reachable) | `200` ready, `503` not ready |

## Known issues

None open. Fixed:

- `/public/extra/award-honors` returned `400` because the function name was built from the URL (`getAward-honorsByUser`). Paths now map to service methods through the allowlist.
- Rate limits were effectively per IP because the limiter read `apiKey` instead of the credential's `api_key` column. They are now per API key.
- The two-segment form could reach any module with a matching service file. Only allowlisted paths are served now.
