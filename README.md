# Monolith to Microservices Converter

An automated system that converts Node.js monolithic applications to microservices architecture.

## Features

- **Automatic Code Analysis**: Identifies services, routes, and dependencies
- **Service Extraction**: Generates standalone microservices with REST APIs
- **Docker Configuration**: Creates Docker files and docker-compose setup
- **Web Interface**: User-friendly React frontend for project management
- **Download Results**: Get the complete converted project as a ZIP file

## System Architecture

\`\`\`
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │  Express Backend│    │  File Processing│
│                 │    │                 │    │                 │
│ • Upload UI     │◄──►│ • File Upload   │◄──►│ • Code Analysis │
│ • Progress      │    │ • Code Analysis │    │ • Service Gen   │
│ • Results       │    │ • Conversion    │    │ • Docker Gen    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
\`\`\`

## Quick Start

### Option 1: Run with Docker Compose
\`\`\`bash
docker-compose -f docker-compose.system.yml up --build
\`\`\`

### Option 2: Run Separately

#### Backend
\`\`\`bash
cd backend
npm install
npm start  # Runs on port 5000
\`\`\`

#### Frontend
\`\`\`bash
cd frontend
npm install
npm run dev  # Runs on port 3000
\`\`\`

## How It Works

1. **Upload**: User uploads a ZIP file containing their Node.js monolith
2. **Analysis**: System analyzes the code to identify:
   - Service classes and their methods
   - API routes and endpoints
   - Dependencies and imports
3. **Conversion**: Generates:
   - Individual microservice applications
   - Updated monolith with HTTP client calls
   - Docker configurations
   - Documentation
4. **Download**: User downloads the complete converted project

## Supported Patterns

The system can identify and extract:

- **Service Classes**: Classes with multiple methods (UserService, PaymentService, etc.)
- **API Routes**: Express.js route definitions
- **Dependencies**: npm packages and local imports
- **Business Logic**: Methods that can be converted to REST endpoints

## Generated Output

For each converted project, you get:

\`\`\`
converted-project/
├── user-service/
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
├── payment-service/
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
├── updated-monolith/
│   ├── app.js
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
\`\`\`

## API Endpoints

- `POST /api/upload` - Upload and analyze project
- `POST /api/convert/:projectId` - Convert to microservices
- `GET /api/project/:projectId` - Get project status
- `GET /api/projects` - List all projects
- `GET /api/download/:projectId` - Download converted project

## Limitations

This is a prototype system with the following limitations:

- **Code Analysis**: Uses regex-based parsing (production would use AST)
- **Database**: In-memory storage (production would use persistent DB)
- **Service Logic**: Generates template code (requires manual implementation)
- **Error Handling**: Basic error handling (production needs comprehensive handling)

## Future Enhancements

- AST-based code analysis
- Database schema migration
- Service discovery integration
- API gateway generation
- Monitoring and logging setup
- Advanced dependency analysis
- Support for other frameworks (Fastify, Koa, etc.)

## Contributing

This is a prototype for demonstration purposes. In a production environment, you would need:

- Comprehensive testing
- Better error handling
- Database persistence
- User authentication
- Rate limiting
- File validation
- Security scanning
\`\`\`
