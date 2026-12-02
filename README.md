# Hotel Offer Orchestrator

Aggregates overlapping hotel offers from two mock suppliers, deduplicates by hotel name, selects the cheapest offer per hotel, and serves price-filtered results from Redis. Temporal.io orchestrates supplier fetches and comparison logic.

## Features

- Parallel supplier fetches via Temporal workflows and activities
- Hotel name normalization and cheapest-offer selection
- Supplier A tie-breaker when prices are equal
- Redis caching with sorted-set price filtering
- Mock Supplier A and Supplier B endpoints
- Health checks for API, Redis, Temporal, and both suppliers
- Docker Compose stack for one-command local deployment

## Technology Stack

- Node.js 20 + TypeScript
- Express.js
- Temporal.io
- Redis (ioredis)
- Zod validation
- Axios
- Docker / Docker Compose

## Architecture Overview

1. `GET /api/hotels` validates query params and asks the hotel service for results.
2. On cache miss, the service starts (or reuses) a Temporal workflow keyed by city.
3. The workflow runs Supplier A and Supplier B activities in parallel.
4. The workflow merges responses, deduplicates by normalized name, and picks the cheapest offer.
5. The API stores the result in Redis (`hash` + `sorted set`) with a TTL.
6. Price filters are applied with `ZRANGEBYSCORE` inside Redis, not in Node.js memory.

```
Client -> Express API -> Temporal Workflow
                           |-> Activity: Supplier A
                           |-> Activity: Supplier B
                       -> Redis cache / price filter
```

## Project Structure

```
src/
  app.ts
  server.ts
  config/
  controllers/
  middlewares/
  routes/
  services/
  suppliers/
  temporal/
    activities/
    workflows/
    client.ts
    worker.ts
  types/
  utils/
  validators/
  workers/
postman/
Dockerfile
docker-compose.yml
```

## Prerequisites

- Docker Desktop / Docker Engine with Compose v2
- Node.js 20+ (only required for local non-Docker development)
- npm 10+

## Environment Variables

Copy `.env.example` to `.env` and adjust as needed.

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | API port |
| `HOST` | `0.0.0.0` | API bind host |
| `REDIS_HOST` | `redis` | Redis hostname |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_TTL_SECONDS` | `300` | Cache TTL for aggregated hotel results |
| `TEMPORAL_ADDRESS` | `temporal:7233` | Temporal frontend address |
| `TEMPORAL_NAMESPACE` | `default` | Temporal namespace |
| `TEMPORAL_TASK_QUEUE` | `hotel-offer-queue` | Worker task queue |
| `SUPPLIER_BASE_URL` | `http://api:3000` | Base URL used by activities/health checks |
| `SUPPLIER_TIMEOUT_MS` | `5000` | Supplier HTTP timeout |
| `LOG_LEVEL` | `info` | `debug` \| `info` \| `warn` \| `error` |

## Installation

```bash
npm install
cp .env.example .env
```

For local (non-Docker) runs, set:

```env
REDIS_HOST=127.0.0.1
TEMPORAL_ADDRESS=127.0.0.1:7233
SUPPLIER_BASE_URL=http://127.0.0.1:3000
```

## Docker Setup (recommended)

From a fresh clone:

```bash
docker compose up --build
```

Services:

| Service | URL |
|---|---|
| API | http://localhost:3000 |
| Temporal UI | http://localhost:8088 |
| Redis | localhost:6379 |
| Temporal | localhost:7233 |

Stop:

```bash
docker compose down
```

Reset volumes:

```bash
docker compose down -v
```

## Local Development

Start infrastructure only:

```bash
docker compose up postgres temporal temporal-ui redis -d
```

Then run API and worker locally:

```bash
npm install
npm run build
npm run dev
npm run dev:worker
```

## API Documentation

### `GET /api/hotels?city=delhi`

Runs aggregation (or serves Redis cache) and returns the best offer per hotel.

### `GET /api/hotels?city=delhi&minPrice=4000&maxPrice=6000`

Applies Redis sorted-set filtering. Supports `minPrice` only or `maxPrice` only.

### `GET /supplierA/hotels?city=delhi`

Mock Supplier A data.

### `GET /supplierB/hotels?city=delhi`

Mock Supplier B data.

### `GET /health`

Reports API, Redis, Temporal, Supplier A, and Supplier B status.

## Sample Request / Response

```bash
curl "http://localhost:3000/api/hotels?city=delhi"
```

```json
{
  "message": "Hotels retrieved successfully",
  "data": [
    {
      "name": "Holtin",
      "price": 5340,
      "supplier": "Supplier B",
      "commissionPct": 20
    },
    {
      "name": "Radison",
      "price": 5900,
      "supplier": "Supplier A",
      "commissionPct": 13
    }
  ]
}
```

Price filter example:

```bash
curl "http://localhost:3000/api/hotels?city=delhi&minPrice=4000&maxPrice=6000"
```

## Temporal Workflow Explanation

- Workflow ID: `hotel-aggregation-{city}`
- If an active workflow already exists for that city, the API reuses it instead of starting a duplicate.
- Activities call the in-process mock supplier HTTP endpoints with retries and timeouts.
- Deduplication and cheapest-offer selection stay inside the deterministic workflow code.
- Redis writes happen in the API/service layer after the workflow returns.

## Redis Caching and Filtering Strategy

Keys:

- `hotels:{city}:ready` — cache marker with TTL
- `hotels:{city}:data` — hash of normalized hotel name → serialized offer JSON
- `hotels:{city}:prices` — sorted set scored by hotel price

Filter flow:

1. Ensure aggregation cache exists (Temporal on miss).
2. `ZRANGEBYSCORE hotels:{city}:prices min max`
3. `HMGET hotels:{city}:data ...members`

Default TTL is 300 seconds.

## Postman Collection

Import:

`postman/Hotel-Offer-Orchestrator.postman_collection.json`

Included requests:

1. Get hotels for Delhi
2. Min + max price filter
3. Min price only
4. Max price only
5. City with no results (`jaipur`)
6. Invalid city
7. Invalid price range
8. Supplier A
9. Supplier B
10. Health check

Collection variable: `baseUrl` = `http://localhost:3000`

## Troubleshooting

**API returns 502 Failed to aggregate hotel offers**

- Confirm `worker` is running: `docker compose ps`
- Open Temporal UI at http://localhost:8088 and inspect failed workflows
- Check worker logs: `docker compose logs worker`

**Redis connection errors**

- Confirm Redis health: `docker compose ps redis`
- Verify `REDIS_HOST` is `redis` inside Compose and `127.0.0.1` for local Node processes

**Supplier checks unhealthy**

- Ensure API is reachable at `SUPPLIER_BASE_URL`
- Test directly: `curl "http://localhost:3000/supplierA/hotels?city=delhi"`

**Stale hotel data**

- Wait for TTL expiry, or flush Redis:

```bash
docker compose exec redis redis-cli FLUSHALL
```

## Useful Commands

```bash
docker compose up --build
docker compose logs -f api worker
docker compose ps
npm run typecheck
npm run build
curl "http://localhost:3000/health"
curl "http://localhost:3000/api/hotels?city=delhi"
```
