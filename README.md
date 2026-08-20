# LetsPlay VR — Booking Platform

A real-time, full-stack booking platform for a VR/trampoline park, built with
React, TypeScript, and Supabase. Atomic PostgreSQL triggers prevent
overbooking under concurrent writes, live WebSocket dashboards give staff a
real-time view of the floor, and an LLM chatbot (via Groq) handles customer
queries that used to go through a manual paper process.

## Features

- Customer-facing booking flow (VR sessions, birthday parties, waivers)
- Staff/admin dashboards for scheduling, attendance, stock, and sales
- Real-time updates over WebSockets — no manual refresh needed
- Supabase Postgres triggers enforcing capacity limits atomically
- LLM chatbot (Groq) for customer support
- Recharge, waiver (with e-signature), and QR-code flows

## Stack

React · TypeScript · Vite · Tailwind CSS · shadcn/ui · Supabase (Postgres,
Edge Functions, Realtime) · Groq

## Getting started

```sh
# Install dependencies
npm i

# Create your own env file with your Supabase project values
cp .env.local.example .env.local   # or create .env.local manually

# Start the dev server
npm run dev
```

### Environment variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable (anon) key |

### Supabase

Database schema and triggers live in `supabase/migrations`. Edge functions
live in `supabase/functions`. Apply migrations and deploy functions with the
[Supabase CLI](https://supabase.com/docs/guides/cli) against your own
project.

## Scripts

```sh
npm run dev        # start the dev server
npm run build       # production build
npm run lint         # lint
npm run test         # run tests
```
