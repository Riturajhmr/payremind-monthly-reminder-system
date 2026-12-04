# PayRemind MVP

A small TypeScript/Express + PostgreSQL backend demonstrating recurring monthly payment reminders.

## Run locally

1. Install Node.js 20+ and Docker.
2. `cp .env.example .env`
3. `docker compose up -d`
4. `npm install`
5. `npm run dev`
6. In another terminal: `npm run scheduler`

API health: `GET http://localhost:3000/health`

## Demo user

This MVP uses an intentionally simple `x-user-id` header as a local authentication placeholder.
Create a user directly in PostgreSQL:

```sql
INSERT INTO users (name,email) VALUES ('Demo User','demo@example.com') RETURNING id;
```

Use the returned UUID as the `x-user-id` header in API requests. This is NOT production authentication.
Replace it with verified JWT/session authentication before deployment.

## Example API calls

Create:
```bash
curl -X POST http://localhost:3000/api/v1/reminders \
  -H 'Content-Type: application/json' -H 'x-user-id: YOUR_USER_UUID' \
  -d '{"title":"Cook salary","category":"SALARY","amount":4000,"dueDay":5}'
```

List:
```bash
curl http://localhost:3000/api/v1/reminders -H 'x-user-id: YOUR_USER_UUID'
```

Update:
```bash
curl -X PATCH http://localhost:3000/api/v1/reminders/REMINDER_UUID \
  -H 'Content-Type: application/json' -H 'x-user-id: YOUR_USER_UUID' \
  -d '{"amount":4500}'
```

Soft delete:
```bash
curl -X DELETE http://localhost:3000/api/v1/reminders/REMINDER_UUID \
  -H 'x-user-id: YOUR_USER_UUID'
```

## Important MVP limitations

- Scheduler uses UTC calendar dates for simplicity. Production must calculate dates using each user's IANA timezone.
- Run only one scheduler process in this MVP. For multiple scheduler instances, use row claiming with `FOR UPDATE SKIP LOCKED`, a transactional outbox publisher, and BullMQ/Redis workers.
- The outbox is populated but email delivery is intentionally not wired. Add an outbox publisher and provider adapter (e.g. Amazon SES) before production.
- Add JWT authentication, rate limiting, request IDs, observability, integration tests, migrations, and provider retry/DLQ handling before production.
- The monthly date calculation clamps dates such as the 31st to the month's final day.
