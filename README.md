# ChattingApp

A full-stack real-time WhatsApp-style chat application built with Spring Boot, Angular, WebSocket, PostgreSQL, and Keycloak.

**Live demo:** [mobinxiv.github.io/ChattingAPP](https://mobinxiv.github.io/ChattingAPP/)  
**API (Swagger):** [conservation-minna-mobinxiv-03031516.apps.mistral.run/swagger-ui/index.html](https://conservation-minna-mobinxiv-03031516.apps.mistral.run/swagger-ui/index.html)

---

## Features

- Real-time one-to-one messaging via WebSocket and STOMP
- Online presence indicators
- Message read receipts
- Media uploads (image, video, audio)
- JWT authentication via Keycloak
- OpenAPI / Swagger documentation

---

## Tech Stack

| Area | Technology |
|---|---|
| Backend | Java 21, Spring Boot 3.5 |
| Real-time | Spring WebSocket + STOMP + SockJS |
| Security | Spring Security + Keycloak OAuth2 |
| Database | PostgreSQL (Neon) |
| Frontend | Angular 20 |
| Auth | Keycloak 26 |
| Container | Docker |
| CI | GitHub Actions |
| CD | GitHub Actions → Koyeb (backend), GitHub Pages (frontend) |

---

## Project Structure

```
ChattingApp/
├── Dockerfile                  # Backend multi-stage Docker build
├── docker-compose.yml          # Local dev stack (postgres + keycloak)
├── .env.example                # Environment variables template
├── .github/
│   └── workflows/
│       ├── ci.yml              # Build & test on every push
│       ├── cd.yml              # Build image → push to GHCR → deploy to Koyeb
│       └── pages.yml           # Build Angular → deploy to GitHub Pages
├── Chat-Api/                   # Spring Boot backend
├── chat-ui/                    # Angular frontend
└── keycloak/
    └── whatsapp-clone-realm.json
```

---

## Local Development

### Prerequisites

- Java 21+
- Node 22+
- Docker + Docker Compose

### 1. Start infrastructure

```bash
docker compose up -d
```

Starts PostgreSQL on `localhost:5435` and Keycloak on `localhost:9090`.

### 2. Run the backend

```bash
cd Chat-Api
./mvnw spring-boot:run
```

API runs on `http://localhost:8000`.

### 3. Run the frontend

```bash
cd chat-ui
npm install
npm start
```

UI runs on `http://localhost:4200`.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

| Variable | Description |
|---|---|
| `SPRING_DATASOURCE_URL` | JDBC PostgreSQL URL |
| `SPRING_DATASOURCE_USERNAME` | DB username |
| `SPRING_DATASOURCE_PASSWORD` | DB password |
| `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUER_URI` | Keycloak realm issuer URL |
| `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI` | Keycloak JWK set URL |
| `ALLOWED_ORIGINS` | Frontend origin for CORS |

---

## CI / CD

| Workflow | Trigger | Action |
|---|---|---|
| `ci.yml` | Every push & PR | Build and test the backend JAR |
| `cd.yml` | Push to `main` | Build Docker image → push to GHCR → redeploy on Koyeb |
| `pages.yml` | Push to `main` (chat-ui changes) | Build Angular → deploy to GitHub Pages |

---

## API Endpoints

### Chats
```
GET  /api/v1/chats
POST /api/v1/chats
```

### Messages
```
GET   /api/v1/messages/chat/{chat-id}
POST  /api/v1/messages
POST  /api/v1/messages/upload-media
PATCH /api/v1/messages?chat-id={chatId}
```

Full interactive docs at `/swagger-ui/index.html`.
