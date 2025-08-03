# Node.js Monolith to Microservices Migration Guide

## Overview
This project demonstrates the step-by-step process of migrating from a monolithic Node.js application to a microservices architecture.

## Project Structure
\`\`\`
├── monolith/                 # Original monolithic application
├── user-service/            # Extracted User microservice
├── updated-monolith/        # Monolith with User service extracted
├── api-docs/                # API documentation
├── docker-compose.yml       # Docker orchestration
└── MIGRATION_GUIDE.md       # This guide
\`\`\`

## Migration Steps

### Step 1: Analyze the Monolith
- **Goal**: Identify components to extract
- **What we found**:
  - UserService: Independent user management
  - PaymentService: Handles payments (stays for now)
  - OrderService: Manages orders (stays for now)
  - Tight coupling in dashboard endpoint

### Step 2: Design the API
- **Approach**: RESTful API design
- **Documentation**: OpenAPI/Swagger specification
- **Key endpoints**:
  - `GET /api/users` - List users
  - `GET /api/users/:id` - Get specific user
  - `POST /api/users` - Create user
  - `PUT /api/users/:id` - Update user
  - `DELETE /api/users/:id` - Delete user

### Step 3: Extract UserService
- **Before**: Direct function calls within monolith
  \`\`\`javascript
  const user = UserService.getUser(id); // Direct call
  \`\`\`
- **After**: HTTP API calls
  \`\`\`javascript
  const user = await axios.get(`http://user-service:3001/api/users/${id}`);
  \`\`\`

### Step 4: Dockerize Services
- Each service has its own Dockerfile
- Docker Compose orchestrates all services
- Health checks ensure service availability

## Running the Project

### Option 1: Run Individual Services
\`\`\`bash
# Terminal 1: Original Monolith
cd monolith
npm install
npm start  # Runs on port 3000

# Terminal 2: User Service
cd user-service
npm install
npm start  # Runs on port 3001

# Terminal 3: Updated Monolith
cd updated-monolith
npm install
npm start  # Runs on port 3002
\`\`\`

### Option 2: Run with Docker Compose
\`\`\`bash
# Build and start all services
docker-compose up --build

# Services will be available at:
# - Original Monolith: http://localhost:3000
# - User Service: http://localhost:3001
# - Updated Monolith: http://localhost:3002
\`\`\`

## Testing the Migration

### Test Original Monolith
\`\`\`bash
# Get all users (direct call)
curl http://localhost:3000/api/users

# Get user dashboard (all direct calls)
curl http://localhost:3000/api/users/1/dashboard
\`\`\`

### Test Microservices Architecture
\`\`\`bash
# Test User Service directly
curl http://localhost:3001/api/users
curl http://localhost:3001/health

# Test Updated Monolith (uses User Service via HTTP)
curl http://localhost:3002/api/users
curl http://localhost:3002/api/users/1/dashboard
\`\`\`

## Key Changes Made

### 1. Service Extraction
- Moved UserService logic to separate application
- Added HTTP endpoints for user operations
- Implemented proper error handling

### 2. Communication Pattern
- **Before**: `UserService.getUser(id)`
- **After**: `await UserServiceClient.getUser(id)`

### 3. Configuration
- Environment variables for service URLs
- Docker networking for service discovery
- Health checks for service monitoring

## Benefits Achieved

1. **Independence**: User service can be deployed separately
2. **Scalability**: Can scale user service independently
3. **Technology Flexibility**: User service could use different tech stack
4. **Team Autonomy**: Different teams can own different services
5. **Fault Isolation**: User service issues don't crash entire system

## Next Steps

1. **Extract Payment Service**: Follow same pattern
2. **Extract Order Service**: Complete the decomposition
3. **Add Database per Service**: Separate data stores
4. **Implement Service Discovery**: Use tools like Consul
5. **Add API Gateway**: Centralize routing and authentication
6. **Monitoring & Logging**: Implement distributed tracing

## Common Challenges & Solutions

### Challenge: Service Communication
- **Problem**: Network calls can fail
- **Solution**: Implement retry logic, circuit breakers

### Challenge: Data Consistency
- **Problem**: Distributed transactions are complex
- **Solution**: Use eventual consistency, saga pattern

### Challenge: Testing
- **Problem**: Integration testing becomes complex
- **Solution**: Contract testing, service virtualization

## Tools Used

- **ESLint**: Dependency analysis
- **Swagger/OpenAPI**: API documentation
- **Docker**: Containerization
- **Docker Compose**: Service orchestration
- **Axios**: HTTP client for service communication
\`\`\`

Finally, let's create a test script to demonstrate the differences:
