# Health 1st Command Center

Team app for Health 1st Chiropractic & Wellness Center. It is built to open inside GoHighLevel as a Custom Menu Link. One shared staff password unlocks it. The app stores clinic operations only: the content queue, approvals, weekly totals, and goals. It does not store patient names or health information.

## Run

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `/today`. The staff password lives in `STAFF_PASSWORD` and is not committed.

## GoHighLevel Custom Menu Link

Paste the public origin plus `/today`.

Example, once this app has a public URL:

`https://YOUR-APP-HOST/today`

The page sends `Content-Security-Policy: frame-ancestors` for:

- `https://*.gohighlevel.com`
- `https://*.leadconnectorhq.com`
- `https://app.health1stchiros.com`
- `https://*.health1stchiros.com`

There is no `X-Frame-Options` header, so those sites can embed the app. In production the session cookie is `SameSite=None; Secure; Partitioned` so it can persist inside the iframe.

GoHighLevel is read-only. Set `GHL_API_KEY` to a private integration token for location `fTFGd5okuF0iXd8mkQje`. Until that key exists, Grow and Plan use manual totals and sample content, and the Today lists stay empty. The app requests contact counts, open-opportunity counts, Social Planner posts, open tasks, and contacts carrying the tags `ig-first` (id `XfGF2FkeHVOc2rNzbSiv`), `needs-front-desk`, and `needs-dr-gina`. A tag that is not in the location yet leaves that list empty. The dashboard shows a first name, last initial, reason, and date only. It does not write to GoHighLevel and it does not save contact records.

## What is sample

Seeded posts, weeks, goals, milestones, ideas, and the Today plan are marked Sample. Money targets are placeholders. Edit them in Grow. Remove the samples from Settings when the clinic's own numbers are in.

## Stack

Next.js App Router, TypeScript, Tailwind, Prisma. This copy uses SQLite because no clinic Postgres was provisioned. Point `DATABASE_URL` at Postgres and change the Prisma datasource provider when the clinic has a database.
