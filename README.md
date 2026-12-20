# Eventful: Event Ticketing API

Backend API for creating events, buying tickets with Paystack, and verifying attendees via QR codes. Built with Node.js, TypeScript, Express, MongoDB and Redis.

**Live API:** [your Render URL]
**API docs:** Postman collection in `docs/Eventful.postman_collection.json`

## Features
- JWT authentication with two roles: `creator` and `eventee`
- Creators create events and see their events, attendees and payments
- Eventees browse events and buy tickets through Paystack
- QR code generated for each paid ticket; creators scan it to verify entry (one-time use)
- Share links for Twitter/X, Facebook, WhatsApp, LinkedIn, Telegram
- Reminders: creators set offsets (e.g. 24h, 168h before); eventees set their own (weeks/days/hours/minutes)
- Analytics: tickets bought, unique eventees, QR scans and revenue, all-time and per event
- Redis caching (cache-aside) for event lists, event details and analytics
- Rate limiting on all routes, stricter on auth routes

## Setup
1. `git clone [your repo URL]` and `cd eventful`
2. `npm install`
3. Copy `.env.example` to `.env` and fill in the values
4. `npm run dev` (development) or `npm run build && npm start` (production)
5. `npm test` to run tests

## Environment variables
See `.env.example`. Required: `MONGO_URI`, `JWT_SECRET`, `PAYSTACK_SECRET_KEY`.
Optional: `REDIS_URL` (app runs without cache), SMTP settings (reminders log to the console without them).

## Endpoints
| Method | Route | Who | Purpose |
|---|---|---|---|
| POST | /api/auth/register, /login | all | Sign up / log in |
| POST | /api/events | creator | Create event |
| GET | /api/events/mine | creator | My events |
| GET | /api/events, /api/events/:id | any | Browse events |
| GET | /api/events/:id/share | any | Social share links |
| POST | /api/tickets/purchase/:eventId | eventee | Start Paystack payment |
| GET | /api/tickets/verify/:reference | eventee | Confirm payment, get QR |
| GET | /api/tickets/mine | eventee | My tickets |
| POST | /api/tickets/scan | creator | Verify QR at the door |
| GET | /api/tickets/event/:eventId | creator | Event attendees |
| GET | /api/tickets/payments | creator | Payment details |
| GET | /api/analytics/overview, /events/:id | creator | Analytics |
| POST/GET/DELETE | /api/reminders | eventee | Custom reminders |
| POST | /api/payments/webhook | Paystack | Payment webhook |

## Notes
- Hosted on Render's free tier: the first request after inactivity may take about a minute, and reminders only run while the service is awake.
- Paystack runs in test mode. Test card: 4084 0840 8408 4081, CVV 408.
