# Backend (PHP + MySQL) — Non-Docker Setup

## Prerequisites
- PHP 8.1+ with extensions: pdo_mysql
- MySQL 8.x (or MariaDB compatible)

## 1) Create database and tables
Run in your MySQL client:

```sql
SOURCE backend/schema.sql;
```

Or copy and paste the statements from `backend/schema.sql`.

## 2) Configure environment
Copy `.env.example` to `.env` and adjust if needed:

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=portfolio_builder
DB_USER=root
DB_PASS=
```

Note: We read env vars via the web server environment; set them when launching, e.g.:

```
DB_HOST=127.0.0.1 DB_USER=root DB_PASS= php -S 0.0.0.0:8000 -t public
```

## 3) Start the backend
From project root or `backend/`:

```
php -v  # ensure PHP is installed
php -m | grep pdo_mysql  # ensure pdo_mysql is available
cd backend
php -S 0.0.0.0:8000 -t public
```

API will be at http://localhost:8000

## Endpoints
- POST /login { username, password }
- GET /me (Authorization: Bearer <token>)
- GET /portfolio
- POST /portfolio { sections: [...] }