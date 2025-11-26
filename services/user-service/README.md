# User Service

## Purpose
Manages user profiles, authentication, and authorization. Handles user registration, login, profile updates, and user-related queries.

## Architecture Layer
**Front End Service** (Professor's Conceptual Layer)

## Responsibilities
- User registration with validation (SSN format, email, state codes, ZIP codes)
- Authentication (login/logout) with JWT token generation
- User profile CRUD operations
- Password hashing with bcrypt
- User booking history retrieval (via API calls to booking service)
- User review management

## Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: MySQL (transactional data)
- **Validation**: Zod
- **Authentication**: JWT + bcrypt
- **Logging**: Winston

## Owned Resources

### Database Tables (MySQL)
- `users` - User profiles and credentials
  - userId (PK, SSN format: NNN-NN-NNNN)
  - firstName, lastName
  - address, city, state, zipCode
  - phone, email
  - passwordHash
  - profileImageUrl
  - createdAt, updatedAt

### Kafka Topics
None (synchronous REST API only)

## API Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | `/register` | Create new user | No |
| POST | `/login` | Authenticate user | No |
| GET | `/:userId` | Get user profile | Yes |
| PUT | `/:userId` | Update user profile | Yes |
| DELETE | `/:userId` | Delete user | Yes |
| GET | `/:userId/bookings` | Get user's bookings | Yes |
| GET | `/:userId/reviews` | Get user's reviews | Yes |

## OpenAPI Specification
See [openapi.yaml](./openapi.yaml)

## Local Development

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed database (optional)
npx prisma db seed

# Run in development mode
npm run dev

# Run tests
npm test
```

## Docker

```bash
# Build image
docker build -t user-service .

# Run container
docker run -p 4001:4001 --env-file .env user-service
```

## Environment Variables

```env
PORT=4001
NODE_ENV=development
MYSQL_HOST=mysql
MYSQL_PORT=3306
MYSQL_DATABASE=travel_system
MYSQL_USER=travel_user
MYSQL_PASSWORD=travel_password_123
JWT_SECRET=your-secret-key
JWT_EXPIRATION=24h
BCRYPT_ROUNDS=10
```

## Validation Rules

### User ID (SSN Format)
- Pattern: `NNN-NN-NNNN` (e.g., `123-45-6789`)
- Must be unique across all users

### State Codes
- Accepts both 2-letter abbreviations (CA, NY, TX) and full state names (California, New York, Texas)
- Case-insensitive validation

### ZIP Codes
- Accepts 5-digit format: `12345`
- Accepts ZIP+4 format: `12345-6789`

### Email
- Standard email format validation
- Must be unique

### Password
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

## Example API Calls

### Register User
```bash
curl -X POST http://localhost:4001/register \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "123-45-6789",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane.doe@example.com",
    "password": "Password123!",
    "address": "123 Main St",
    "city": "San Francisco",
    "state": "CA",
    "zipCode": "94102",
    "phone": "415-555-0123"
  }'
```

Expected response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "123-45-6789",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane.doe@example.com"
  }
}
```

### Login
```bash
curl -X POST http://localhost:4001/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane.doe@example.com",
    "password": "Password123!"
  }'
```

### Get User Profile
```bash
curl http://localhost:4001/123-45-6789 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Health Check
```bash
curl http://localhost:4001/health
```

Expected response:
```json
{
  "status": "healthy",
  "database": "connected",
  "timestamp": "2025-11-26T14:46:07Z"
}
```

## Database Schema

```prisma
model User {
  userId String @id // SSN format: NNN-NN-NNNN
  firstName String
  lastName String
  email String @unique
  passwordHash String
  address String?
  city String?
  state String?
  zipCode String?
  phone String?
  profileImageUrl String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

## Security Considerations

- Passwords are hashed using bcrypt with configurable rounds (default: 10)
- JWT tokens include userId and role claims
- Sensitive fields (passwordHash) are excluded from API responses
- Rate limiting should be implemented (TODO)

## Testing Strategy

- Unit tests: Validation helpers, password hashing
- Integration tests: Full registration/login flows with test database
- E2E tests: Via API Gateway

## Future Enhancements

- [ ] Email verification workflow
- [ ] Password reset functionality
- [ ] Two-factor authentication (2FA)
- [ ] OAuth integration (Google, Facebook)
- [ ] User activity logging
- [ ] Account suspension/deactivation
