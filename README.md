# Chat-Api

Real-time WhatsApp-style messaging backend built with Spring Boot, WebSocket, PostgreSQL, and Keycloak.

This project provides the API and event layer for a chat application with one-to-one conversations, media sharing, read receipts, and live user notifications.

## Overview

The backend exposes REST endpoints for managing chats and messages, and uses STOMP over SockJS for live communication between clients. Authentication is handled with Keycloak and Spring Security, while PostgreSQL stores the application state.

## Features

- Real-time messaging via WebSocket and STOMP
- One-to-one chat creation and retrieval
- Message history and chat timeline support
- Read-state tracking for messages
- Media uploads for image, video, and audio content
- Per-user live notifications
- JWT-based auth via Keycloak
- OpenAPI / Swagger documentation
- Dockerized local infrastructure for PostgreSQL and Keycloak

## Tech Stack

| Area | Technology |
| --- | --- |
| Language | Java 21 |
| Framework | Spring Boot 3.5 |
| API | Spring Web MVC |
| Real-time | Spring WebSocket + STOMP + SockJS |
| Security | Spring Security + Keycloak OAuth2 Resource Server |
| Persistence | Spring Data JPA + PostgreSQL |
| Migrations | Flyway |
| Documentation | SpringDoc OpenAPI |
| Local infrastructure | Docker Compose |

## Project Structure

```text
ChattingApp/
├── README.md
├── docker-compose.yml
├── Chat-Api/
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   └── src/
│       ├── main/
│       │   ├── java/com/mobin/chat/
│       │   │   ├── chat/
│       │   │   ├── common/
│       │   │   ├── file/
│       │   │   ├── interceptor/
│       │   │   ├── message/
│       │   │   ├── notification/
│       │   │   ├── security/
│       │   │   ├── user/
│       │   │   └── ws/
│       │   └── resources/
│       │       ├── application.yml
│       │       └── db/migration/
│       └── test/java/
└── ...
```

## Prerequisites

Before running the project, make sure you have:

- Java 21+
- Maven 3.9+ or the bundled Maven wrapper
- Docker and Docker Compose

## Local Setup

### 1) Start dependencies

From the repository root:

```bash
docker compose up -d
```

This starts:

- PostgreSQL at `localhost:5435`
- Keycloak at `localhost:9090`

The application configuration expects:

- Database: `chat_app`
- Username: `username`
- Password: `password`

### 2) Configure Keycloak

Open the Keycloak admin console:

```text
http://localhost:9090
```

Create or import a realm matching the configured issuer URI in `application.yml`:

```text
http://localhost:9090/realms/whatsapp-clone
```

Then configure a client and JWT audience as required by your frontend or API clients.

### 3) Run the API

```bash
cd Chat-Api
./mvnw spring-boot:run
```

The application will start on:

```text
http://localhost:8080
```

## WebSocket

The backend exposes a SockJS/STOMP endpoint for real-time events:

```text
ws://localhost:8080/ws
```

The app configures:

- application destination prefix: `/app`
- broker destination prefix: `/user`
- user-specific subscriptions: `/user/*`

## REST API

### Chats

```http
POST /api/v1/chats?sender-id={senderId}&receiver-id={receiverId}
GET /api/v1/chats
```

### Messages

```http
POST /api/v1/messages
POST /api/v1/messages/upload-media
PATCH /api/v1/messages?chat-id={chatId}
GET /api/v1/messages/chat/{chat-id}
```

## API Documentation

Swagger UI is available once the app is running:

```text
http://localhost:8080/swagger-ui/index.html
```

## Notes

This repo is focused on the backend layer. The application currently supports one-to-one messaging and is a good foundation for extending into features such as:

- group chats
- user profiles
- richer notifications
- frontend client integration
- improved message delivery status workflows

## Project Status

The project is actively evolving as a messaging backend and is intended for learning, experimentation, and extension.

This project is provided as-is for educational and development purposes.