# Multi-Auth Demo API

A comprehensive demonstration API server showcasing multiple authentication methods in a single Node.js/TypeScript/Express application.

## Overview

This project demonstrates three different authentication methods:

1. **API Key Authentication** - Simple header-based authentication using API keys
2. **JWT (JSON Web Token)** - Token-based authentication with stateless sessions
3. **OAuth 2.0** - Third-party authentication using Google OAuth 2.0

Plus one fully public endpoint that requires no authentication.

## Features

- 🚀 **Express + TypeScript** backend with clean, layered architecture
- 🎨 **Eye-catching GUI** - Single-page dashboard with Tailwind CSS
- 📚 **OpenAPI/Swagger Documentation** - Interactive API documentation at `/docs`
- 🔒 **Multiple Auth Methods** - API Key, JWT, and OAuth 2.0
- 🛡️ **Security Features** - Rate limiting, error handling, request logging
- ✅ **Jest Tests** - Comprehensive test coverage for all endpoints
- 🌓 **Dark/Light Mode** - Toggle theme with localStorage persistence

## Endpoints

### Public Endpoint
- `GET /public/hello` - No authentication required

### API Key Authentication
- `GET /apikey/secret` - Requires `x-api-key` header

### JWT Authentication
- `POST /jwt/login` - Login with username/password, receive JWT token
- `GET /jwt/profile` - Access protected profile using JWT token

### OAuth 2.0 Authentication
- `GET /oauth2/login` - Initiate Google OAuth flow
- `GET /oauth2/callback` - OAuth callback handler
- `GET /oauth2/user` - Get user profile using OAuth session

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and fill in your configuration values.

3. **Run in development:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   - Frontend Dashboard: http://localhost:3000
   - API Documentation: http://localhost:3000/docs

## Testing

Run the test suite:
```bash
npm test
```

## Documentation

For detailed setup instructions, including OAuth 2.0 configuration, see [SETUP.md](SETUP.md).

## Tech Stack

- **Backend:** Node.js, TypeScript, Express
- **Frontend:** HTML, CSS (Tailwind CDN), Vanilla JavaScript
- **Authentication:** JWT, OAuth 2.0 (Google)
- **Documentation:** Swagger/OpenAPI
- **Testing:** Jest, Supertest
- **Code Quality:** ESLint, Prettier

## License

MIT

