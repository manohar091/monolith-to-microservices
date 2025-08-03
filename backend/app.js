const express = require("express")
const multer = require("multer")
const cors = require("cors")
const path = require("path")
const fs = require("fs").promises
const AdmZip = require("adm-zip")
const { v4: uuidv4 } = require("uuid")

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())
app.use("/uploads", express.static("uploads"))
app.use("/converted", express.static("converted"))

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/")
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${file.originalname}`
    cb(null, uniqueName)
  },
})

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/zip" || file.originalname.endsWith(".zip")) {
      cb(null, true)
    } else {
      cb(new Error("Only ZIP files are allowed"), false)
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
})

// In-memory storage for projects (in production, use a database)
const projects = new Map()

// Code Analysis Service
class CodeAnalyzer {
  static async analyzeProject(projectPath) {
    const analysis = {
      services: [],
      dependencies: [],
      routes: [],
      models: [],
    }

    try {
      const files = await this.getAllJSFiles(projectPath)

      for (const file of files) {
        const content = await fs.readFile(file, "utf8")

        // Analyze for potential services (classes, modules)
        const services = this.extractServices(content, file)
        analysis.services.push(...services)

        // Analyze routes
        const routes = this.extractRoutes(content, file)
        analysis.routes.push(...routes)

        // Analyze dependencies
        const deps = this.extractDependencies(content)
        analysis.dependencies.push(...deps)
      }

      // Remove duplicates and categorize
      analysis.services = this.categorizeServices(analysis.services)
      analysis.dependencies = [...new Set(analysis.dependencies)]

      return analysis
    } catch (error) {
      console.error("Analysis error:", error)
      return analysis
    }
  }

  static async getAllJSFiles(dir) {
    const files = []

    try {
      const entries = await fs.readdir(dir, { withFileTypes: true })

      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name)

        if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") {
          const subFiles = await this.getAllJSFiles(fullPath)
          files.push(...subFiles)
        } else if (entry.isFile() && (entry.name.endsWith(".js") || entry.name.endsWith(".ts"))) {
          files.push(fullPath)
        }
      }
    } catch (error) {
      console.error("Error reading directory:", error)
    }

    return files
  }

  static extractServices(content, filePath) {
    const services = []

    // Look for class definitions
    const classRegex = /class\s+(\w+)\s*{([^}]*)}/g
    let match

    while ((match = classRegex.exec(content)) !== null) {
      const className = match[1]
      const classBody = match[2]

      // Determine service type based on name patterns
      let serviceType = "general"
      if (className.toLowerCase().includes("user")) serviceType = "user"
      else if (className.toLowerCase().includes("payment")) serviceType = "payment"
      else if (className.toLowerCase().includes("order")) serviceType = "order"
      else if (className.toLowerCase().includes("auth")) serviceType = "auth"
      else if (className.toLowerCase().includes("product")) serviceType = "product"

      // Extract methods
      const methodRegex = /static\s+(\w+)\s*$$[^)]*$$\s*{/g
      const methods = []
      let methodMatch

      while ((methodMatch = methodRegex.exec(classBody)) !== null) {
        methods.push(methodMatch[1])
      }

      services.push({
        name: className,
        type: serviceType,
        methods,
        filePath: path.basename(filePath),
        extractable: methods.length > 2, // Only extract if it has multiple methods
      })
    }

    return services
  }

  static extractRoutes(content, filePath) {
    const routes = []
    const routeRegex = /app\.(get|post|put|delete|patch)\s*\(\s*['"`]([^'"`]+)['"`]/g
    let match

    while ((match = routeRegex.exec(content)) !== null) {
      routes.push({
        method: match[1].toUpperCase(),
        path: match[2],
        filePath: path.basename(filePath),
      })
    }

    return routes
  }

  static extractDependencies(content) {
    const deps = []
    const requireRegex = /require\s*$$\s*['"`]([^'"`]+)['"`]\s*$$/g
    const importRegex = /import.*from\s*['"`]([^'"`]+)['"`]/g

    let match

    while ((match = requireRegex.exec(content)) !== null) {
      if (!match[1].startsWith(".")) {
        deps.push(match[1])
      }
    }

    while ((match = importRegex.exec(content)) !== null) {
      if (!match[1].startsWith(".")) {
        deps.push(match[1])
      }
    }

    return deps
  }

  static categorizeServices(services) {
    return services
      .map((service) => ({
        ...service,
        priority: this.calculateExtractionPriority(service),
        complexity: this.calculateComplexity(service),
      }))
      .sort((a, b) => b.priority - a.priority)
  }

  static calculateExtractionPriority(service) {
    let priority = 0

    // Higher priority for common service types
    if (["user", "auth", "payment", "order"].includes(service.type)) {
      priority += 10
    }

    // Higher priority for services with more methods
    priority += service.methods.length * 2

    // Higher priority if extractable
    if (service.extractable) {
      priority += 5
    }

    return priority
  }

  static calculateComplexity(service) {
    if (service.methods.length <= 3) return "Low"
    if (service.methods.length <= 6) return "Medium"
    return "High"
  }
}

// Microservice Generator
class MicroserviceGenerator {
  static async generateMicroservices(projectId, analysis, originalPath) {
    const convertedPath = path.join("converted", projectId)
    await fs.mkdir(convertedPath, { recursive: true })

    const generatedServices = []

    // Generate microservices for extractable services
    for (const service of analysis.services.filter((s) => s.extractable)) {
      const serviceName = service.name.toLowerCase().replace("service", "")
      const serviceDir = path.join(convertedPath, `${serviceName}-service`)

      await fs.mkdir(serviceDir, { recursive: true })

      // Generate service files
      await this.generateServiceApp(serviceDir, service, analysis.dependencies)
      await this.generatePackageJson(serviceDir, service)
      await this.generateDockerfile(serviceDir, service)

      generatedServices.push({
        name: `${serviceName}-service`,
        port: 3001 + generatedServices.length,
        type: service.type,
        methods: service.methods,
      })
    }

    // Generate updated monolith
    await this.generateUpdatedMonolith(convertedPath, analysis, generatedServices)

    // Generate docker-compose
    await this.generateDockerCompose(convertedPath, generatedServices)

    // Generate documentation
    await this.generateDocumentation(convertedPath, analysis, generatedServices)

    return generatedServices
  }

  static async generateServiceApp(serviceDir, service, dependencies) {
    const serviceName = service.name.toLowerCase().replace("service", "")
    const port = 3001 + Math.floor(Math.random() * 100) // Random port for demo

    const appContent = `const express = require('express')
const app = express()
const PORT = process.env.PORT || ${port}

app.use(express.json())

// ${service.name} - Extracted Microservice
class ${service.name} {
  // TODO: Implement your business logic here
  ${service.methods
    .map(
      (method) => `
  static ${method}(data) {
    // Implement ${method} logic
    console.log('${method} called with:', data)
    return { success: true, message: '${method} executed' }
  }`,
    )
    .join("\n")}
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: '${serviceName}-service',
    timestamp: new Date().toISOString()
  })
})

// API Routes
${service.methods
  .map(
    (method) => `
app.get('/api/${serviceName}/${method.toLowerCase()}', (req, res) => {
  try {
    const result = ${service.name}.${method}(req.query)
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/${serviceName}/${method.toLowerCase()}', (req, res) => {
  try {
    const result = ${service.name}.${method}(req.body)
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})`,
  )
  .join("\n")}

app.listen(PORT, () => {
  console.log(\`${service.name} running on port \${PORT}\`)
})

module.exports = app`

    await fs.writeFile(path.join(serviceDir, "app.js"), appContent)
  }

  static async generatePackageJson(serviceDir, service) {
    const serviceName = service.name.toLowerCase().replace("service", "")

    const packageJson = {
      name: `${serviceName}-service`,
      version: "1.0.0",
      description: `Extracted ${service.name} microservice`,
      main: "app.js",
      scripts: {
        start: "node app.js",
        dev: "nodemon app.js",
      },
      dependencies: {
        express: "^4.18.2",
      },
      devDependencies: {
        nodemon: "^3.0.1",
      },
    }

    await fs.writeFile(path.join(serviceDir, "package.json"), JSON.stringify(packageJson, null, 2))
  }

  static async generateDockerfile(serviceDir, service) {
    const dockerfile = `FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "app.js"]`

    await fs.writeFile(path.join(serviceDir, "Dockerfile"), dockerfile)
  }

  static async generateUpdatedMonolith(convertedPath, analysis, services) {
    const monolithDir = path.join(convertedPath, "updated-monolith")
    await fs.mkdir(monolithDir, { recursive: true })

    const appContent = `const express = require('express')
const axios = require('axios')
const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

// Service URLs (configured via environment variables)
const SERVICE_URLS = {
${services.map((service) => `  '${service.name}': process.env.${service.name.toUpperCase().replace("-", "_")}_URL || 'http://localhost:${service.port}'`).join(",\n")}
}

// HTTP Clients for Microservices
${services
  .map(
    (service) => `
class ${service.name
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join("")}Client {
  static async callService(endpoint, method = 'GET', data = null) {
    try {
      const url = \`\${SERVICE_URLS['${service.name}']}\${endpoint}\`
      const config = { method, url }
      
      if (data && (method === 'POST' || method === 'PUT')) {
        config.data = data
      }
      
      const response = await axios(config)
      return response.data
    } catch (error) {
      throw new Error(\`${service.name} service error: \${error.message}\`)
    }
  }
}`,
  )
  .join("\n")}

// Updated routes that proxy to microservices
${services
  .map((service) => {
    const serviceName = service.name.replace("-service", "")
    return service.methods
      .map(
        (method) => `
app.get('/api/${serviceName}/${method.toLowerCase()}', async (req, res) => {
  try {
    const result = await ${service.name
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join("")}Client.callService('/api/${serviceName}/${method.toLowerCase()}')
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post('/api/${serviceName}/${method.toLowerCase()}', async (req, res) => {
  try {
    const result = await ${service.name
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join("")}Client.callService('/api/${serviceName}/${method.toLowerCase()}', 'POST', req.body)
    res.json(result)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})`,
      )
      .join("\n")
  })
  .join("\n")}

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'updated-monolith',
    connectedServices: Object.keys(SERVICE_URLS)
  })
})

app.listen(PORT, () => {
  console.log(\`Updated Monolith running on port \${PORT}\`)
  console.log('Connected services:', Object.keys(SERVICE_URLS))
})

module.exports = app`

    await fs.writeFile(path.join(monolithDir, "app.js"), appContent)

    // Generate package.json for updated monolith
    const packageJson = {
      name: "updated-monolith",
      version: "1.0.0",
      description: "Monolith with extracted microservices",
      main: "app.js",
      scripts: {
        start: "node app.js",
        dev: "nodemon app.js",
      },
      dependencies: {
        express: "^4.18.2",
        axios: "^1.6.0",
      },
      devDependencies: {
        nodemon: "^3.0.1",
      },
    }

    await fs.writeFile(path.join(monolithDir, "package.json"), JSON.stringify(packageJson, null, 2))

    // Generate Dockerfile for updated monolith
    const dockerfile = `FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "app.js"]`

    await fs.writeFile(path.join(monolithDir, "Dockerfile"), dockerfile)
  }

  static async generateDockerCompose(convertedPath, services) {
    const dockerCompose = {
      version: "3.8",
      services: {},
    }

    // Add microservices
    services.forEach((service, index) => {
      dockerCompose.services[service.name] = {
        build: `./${service.name}`,
        ports: [`${service.port}:3000`],
        environment: ["NODE_ENV=development"],
        healthcheck: {
          test: [`CMD`, `curl`, `-f`, `http://localhost:3000/health`],
          interval: "30s",
          timeout: "10s",
          retries: 3,
        },
      }
    })

    // Add updated monolith
    dockerCompose.services["updated-monolith"] = {
      build: "./updated-monolith",
      ports: ["3000:3000"],
      environment: [
        "NODE_ENV=development",
        ...services.map((service) => `${service.name.toUpperCase().replace("-", "_")}_URL=http://${service.name}:3000`),
      ],
      depends_on: services.map((service) => service.name),
    }

    await fs.writeFile(
      path.join(convertedPath, "docker-compose.yml"),
      `# Generated Docker Compose Configuration
# Run with: docker-compose up --build

version: '3.8'

services:
${Object.entries(dockerCompose.services)
  .map(
    ([name, config]) => `
  ${name}:
    build: ./${name}
    ports:
      - "${config.ports[0]}"
    environment:
${config.environment.map((env) => `      - ${env}`).join("\n")}
${config.depends_on ? `    depends_on:\n${config.depends_on.map((dep) => `      - ${dep}`).join("\n")}` : ""}
${
  config.healthcheck
    ? `    healthcheck:
      test: ${JSON.stringify(config.healthcheck.test)}
      interval: ${config.healthcheck.interval}
      timeout: ${config.healthcheck.timeout}
      retries: ${config.healthcheck.retries}`
    : ""
}`,
  )
  .join("\n")}

networks:
  default:
    driver: bridge`,
    )
  }

  static async generateDocumentation(convertedPath, analysis, services) {
    const readme = `# Converted Microservices Project

## Overview
This project has been automatically converted from a monolithic architecture to microservices.

## Generated Services
${services
  .map(
    (service) => `
### ${service.name}
- **Type**: ${service.type}
- **Port**: ${service.port}
- **Methods**: ${service.methods.join(", ")}
- **Health Check**: http://localhost:${service.port}/health
`,
  )
  .join("\n")}

## Architecture Changes

### Before (Monolith)
- All services in single application
- Direct function calls between components
- Single deployment unit

### After (Microservices)
- Services separated into independent applications
- HTTP API communication between services
- Independent deployment and scaling

## Running the Project

### Using Docker Compose (Recommended)
\`\`\`bash
docker-compose up --build
\`\`\`

### Running Individual Services
${services
  .map(
    (service) => `
\`\`\`bash
cd ${service.name}
npm install
npm start  # Runs on port ${service.port}
\`\`\`
`,
  )
  .join("\n")}

## API Endpoints

### Updated Monolith (Port 3000)
${services
  .map((service) => {
    const serviceName = service.name.replace("-service", "")
    return service.methods
      .map(
        (method) => `
- GET /api/${serviceName}/${method.toLowerCase()}
- POST /api/${serviceName}/${method.toLowerCase()}`,
      )
      .join("\n")
  })
  .join("\n")}

### Direct Service Access
${services
  .map((service) => {
    const serviceName = service.name.replace("-service", "")
    return `
#### ${service.name} (Port ${service.port})
${service.methods
  .map(
    (method) => `- GET /api/${serviceName}/${method.toLowerCase()}
- POST /api/${serviceName}/${method.toLowerCase()}`,
  )
  .join("\n")}`
  })
  .join("\n")}

## Testing

\`\`\`bash
# Test updated monolith
curl http://localhost:3000/health

# Test individual services
${services.map((service) => `curl http://localhost:${service.port}/health`).join("\n")}
\`\`\`

## Next Steps

1. **Review Generated Code**: Check the generated services and modify as needed
2. **Add Business Logic**: Implement actual business logic in service methods
3. **Database Integration**: Add database connections to each service
4. **Error Handling**: Enhance error handling and retry mechanisms
5. **Monitoring**: Add logging and monitoring solutions
6. **Security**: Implement authentication and authorization
7. **Testing**: Add unit and integration tests

## Original Analysis Results

### Services Found
${analysis.services
  .map(
    (service) => `
- **${service.name}** (${service.type})
  - Methods: ${service.methods.join(", ")}
  - Complexity: ${service.complexity}
  - Extractable: ${service.extractable ? "Yes" : "No"}
`,
  )
  .join("\n")}

### Dependencies
${analysis.dependencies.map((dep) => `- ${dep}`).join("\n")}

### Routes Found
${analysis.routes.map((route) => `- ${route.method} ${route.path}`).join("\n")}
`

    await fs.writeFile(path.join(convertedPath, "README.md"), readme)
  }
}

// API Routes

// Upload and analyze project
app.post("/api/upload", upload.single("project"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" })
    }

    const projectId = uuidv4()
    const extractPath = path.join("uploads", `extracted-${projectId}`)

    // Extract ZIP file
    const zip = new AdmZip(req.file.path)
    zip.extractAllTo(extractPath, true)

    // Analyze the project
    console.log("Analyzing project...")
    const analysis = await CodeAnalyzer.analyzeProject(extractPath)

    // Store project info
    projects.set(projectId, {
      id: projectId,
      name: req.body.name || "Unnamed Project",
      originalFile: req.file.filename,
      extractPath,
      analysis,
      status: "analyzed",
      createdAt: new Date(),
      services: [],
    })

    res.json({
      projectId,
      analysis,
      message: "Project analyzed successfully",
    })
  } catch (error) {
    console.error("Upload error:", error)
    res.status(500).json({ error: "Failed to process project" })
  }
})

// Convert project to microservices
app.post("/api/convert/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params
    const project = projects.get(projectId)

    if (!project) {
      return res.status(404).json({ error: "Project not found" })
    }

    if (project.status === "converting") {
      return res.status(409).json({ error: "Conversion already in progress" })
    }

    // Update status
    project.status = "converting"
    projects.set(projectId, project)

    // Generate microservices
    console.log("Generating microservices...")
    const services = await MicroserviceGenerator.generateMicroservices(projectId, project.analysis, project.extractPath)

    // Update project with results
    project.services = services
    project.status = "completed"
    project.convertedAt = new Date()
    projects.set(projectId, project)

    res.json({
      projectId,
      services,
      message: "Project converted successfully",
    })
  } catch (error) {
    console.error("Conversion error:", error)

    // Update status to failed
    const project = projects.get(req.params.projectId)
    if (project) {
      project.status = "failed"
      project.error = error.message
      projects.set(req.params.projectId, project)
    }

    res.status(500).json({ error: "Failed to convert project" })
  }
})

// Get project status
app.get("/api/project/:projectId", (req, res) => {
  const { projectId } = req.params
  const project = projects.get(projectId)

  if (!project) {
    return res.status(404).json({ error: "Project not found" })
  }

  res.json(project)
})

// List all projects
app.get("/api/projects", (req, res) => {
  const projectList = Array.from(projects.values()).map((project) => ({
    id: project.id,
    name: project.name,
    status: project.status,
    createdAt: project.createdAt,
    convertedAt: project.convertedAt,
    servicesCount: project.services.length,
  }))

  res.json(projectList)
})

// Download converted project
app.get("/api/download/:projectId", async (req, res) => {
  try {
    const { projectId } = req.params
    const project = projects.get(projectId)

    if (!project || project.status !== "completed") {
      return res.status(404).json({ error: "Converted project not found" })
    }

    const convertedPath = path.join("converted", projectId)
    const zipPath = path.join("converted", `${projectId}.zip`)

    // Create ZIP of converted project
    const zip = new AdmZip()
    zip.addLocalFolder(convertedPath)
    zip.writeZip(zipPath)

    res.download(zipPath, `${project.name}-converted.zip`)
  } catch (error) {
    console.error("Download error:", error)
    res.status(500).json({ error: "Failed to download project" })
  }
})

// Create necessary directories
async function initializeDirectories() {
  const dirs = ["uploads", "converted"]
  for (const dir of dirs) {
    try {
      await fs.mkdir(dir, { recursive: true })
    } catch (error) {
      console.error(`Failed to create ${dir} directory:`, error)
    }
  }
}

// Start server
initializeDirectories().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Monolith Converter API running on port ${PORT}`)
    console.log(`📁 Upload endpoint: http://localhost:${PORT}/api/upload`)
  })
})

module.exports = app
