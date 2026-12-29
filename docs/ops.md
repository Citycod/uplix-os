# Operations notes

## Daily web push reminders

The production schedule sends one generic reminder at 06:30 UTC (07:30 in the default `Africa/Lagos` timezone). The reminder payload contains no account, finance, habit, journal, people, or book information. Push subscriptions live in `public.push_subscriptions` and can be removed from Settings per device.

Set these variables in the production deployment and local `.env`:

- `NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY`: base64url encoded uncompressed P-256 public key.
- `WEB_PUSH_PRIVATE_KEY`: base64url encoded P-256 private scalar; server only.
- `WEB_PUSH_SUBJECT`: a `mailto:` contact address for the push application server.
- `CRON_SECRET`: a random secret used to authorize the scheduled endpoint.

Generate a VAPID key pair with Node.js built-in crypto (no package install needed):

```sh
node --input-type=module -e 'import { generateKeyPairSync } from "node:crypto"; const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" }); const pub = pair.publicKey.export({ format: "jwk" }); const priv = pair.privateKey.export({ format: "jwk" }); const publicKey = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, "base64url"), Buffer.from(pub.y, "base64url")]).toString("base64url"); console.log(`NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY=${publicKey}`); console.log(`WEB_PUSH_PRIVATE_KEY=${priv.d}`);'
```

Generate `CRON_SECRET` separately with a cryptographically secure random value. Never commit the generated private key or cron secret. The scheduler is declared in `vercel.json`; scheduled requests are sent only to production deployments and must carry `Authorization: Bearer <CRON_SECRET>`.

## Offline privacy

The service worker caches only `/offline.html`. It does not cache authenticated navigations, API responses, finance, reflections, people, habits, or books. When offline, users see a clear connection message and can reconnect before saving changes.
