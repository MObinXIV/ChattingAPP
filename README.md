# WhatsApp Clone API

A real-time chat backend built with **Spring Boot**, **WebSocket (STOMP)**, and **Keycloak**. It powers one-to-one messaging with delivery/read states, media attachments, and live push notifications — the foundation for a full WhatsApp-style chat application.

## Features

- **Real-Time Messaging** — WebSocket (STOMP over SockJS) for instant message delivery, no polling
- **OAuth2 Authentication** — secured via Keycloak as the identity provider
- **One-to-One Chats** — create and retrieve conversations between two users, ordered by latest activity
- **Message States** — tracks `SENT` / `SEEN` per message, with unread-count and last-message previews per chat
- **Media Messages** — send images, video, and audio as attachments alongside plain text
- **Live Notifications** — per-user WebSocket notifications for new messages, media, and read receipts
- **API Documentation** — Swagger/OpenAPI 3
- **Database Migrations** — versioned schema via Flyway

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Spring Boot 3.5 |
| Real-Time | Spring WebSocket + STOMP (SockJS) |
| Auth | Keycloak (OAuth2 Resource Server) + Spring Security Messaging |
| Persistence | Spring Data JPA, PostgreSQL |
| Migrations | Flyway |
| Docs | SpringDoc OpenAPI (Swagger UI) |
| Containerization | Docker Compose |

## Project Structure

```
com/mobi/whatsappcloneapi/
├── chat/            # Chat (conversation) entity, service, controller
├── message/         # Messages — text & media, sent/seen state
├── user/            # User accounts
├── notification/    # WebSocket push notifications
├── file/            # Media upload handling
├── security/        # Auth & security config
└── common/          # Shared base entities, utils

ws/
└── WebSocketConfig.java   # STOMP endpoint & message broker setup
```

## Getting Started

### Prerequisites
- Java 21+
- Maven (or the included `./mvnw` wrapper)
- Docker & Docker Compose

### Run dependencies (PostgreSQL + Keycloak)

```bash
docker compose up
```

- PostgreSQL on `localhost:5433`
- Keycloak admin console on `localhost:9090` (default admin/admin — set up a realm and client before running the API)

### Run the API

```bash
cd WhatsApp-Clone-Api
./mvnw spring-boot:run
```

### WebSocket Endpoint

Clients connect via SockJS/STOMP at:

```
ws://localhost:8080/ws
```

### API Documentation

Swagger UI is available once the app is running (default path `/swagger-ui/index.html`).

## To Be Implemented

- **Group Chats** — extend the chat model beyond one-to-one to support multi-user group conversations.
- **Frontend** — an Angular client (the API's WebSocket CORS config already targets `localhost:4200`) providing the actual chat UI on top of this backend.

## License

This project is open source and available for learning/reference purposes.