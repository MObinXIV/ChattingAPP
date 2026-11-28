# Chat-UI (Angular)

Real-time WhatsApp-style Angular 20 frontend for `Chat-Api`.

## Prerequisites

- Node.js 22+ & npm
- Docker services (`postgres` and `keycloak`) running from the repository root (`docker compose up -d`)
- `Chat-Api` running on `http://localhost:8080`

## Keycloak Client Setup

In Keycloak (`http://localhost:9090`, realm `whatsapp-clone`):

1. Create a public OpenID Connect client (default ID in `src/environments/environment*.ts`: `whats-app-clone-app`).
2. Enable **Standard Flow**.
3. Set **Valid redirect URIs** to `http://localhost:4200/*`.
4. Set **Web origins** to `http://localhost:4200`.

## Running Locally

```bash
npm install
npm start
```

Open `http://localhost:4200` (required by `Chat-Api` CORS and WebSocket origin config).

## Build & Tests

```bash
npm run build
npm test -- --watch=false --browsers=ChromeHeadless
```
