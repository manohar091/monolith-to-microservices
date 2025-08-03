"use client"

import { useState, useEffect } from "react"
import { Upload, Download, Eye, CheckCircle, Clock, AlertCircle, FileText, Server, Code } from "lucide-react"
import "./App.css"

const API_BASE = "http://localhost:5000/api"

function App() {
  const [projects, setProjects] = useState([])
  const [currentProject, setCurrentProject] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [converting, setConverting] = useState(false)
  const [activeTab, setActiveTab] = useState("upload")

  useEffect(() => {
    fetchProjects()
  }, [])

  const fetchProjects = async () => {
    try {
      const response = await fetch(`${API_BASE}/projects`)
      const data = await response.json()
      setProjects(data)
    } catch (error) {
      console.error("Failed to fetch projects:", error)
    }
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append("project", file)
    formData.append("name", file.name.replace(".zip", ""))

    try {
      const response = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (response.ok) {
        setCurrentProject(data)
        setActiveTab("analysis")
        fetchProjects()
      } else {
        alert(`Upload failed: ${data.error}`)
      }
    } catch (error) {
      alert(`Upload failed: ${error.message}`)
    } finally {
      setUploading(false)
    }
  }

  const handleConvert = async (projectId) => {
    setConverting(true)

    try {
      const response = await fetch(`${API_BASE}/convert/${projectId}`, {
        method: "POST",
      })

      const data = await response.json()

      if (response.ok) {
        setCurrentProject((prev) => ({
          ...prev,
          services: data.services,
          status: "completed",
        }))
        setActiveTab("results")
        fetchProjects()
      } else {
        alert(`Conversion failed: ${data.error}`)
      }
    } catch (error) {
      alert(`Conversion failed: ${error.message}`)
    } finally {
      setConverting(false)
    }
  }

  const handleDownload = async (projectId, projectName) => {
    try {
      const response = await fetch(`${API_BASE}/download/${projectId}`)

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${projectName}-converted.zip`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        alert("Download failed")
      }
    } catch (error) {
      alert(`Download failed: ${error.message}`)
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case "analyzed":
        return <Eye className="w-4 h-4 text-blue-500" />
      case "converting":
        return <Clock className="w-4 h-4 text-yellow-500 animate-spin" />
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusText = (status) => {
    switch (status) {
      case "analyzed":
        return "Ready to Convert"
      case "converting":
        return "Converting..."
      case "completed":
        return "Completed"
      case "failed":
        return "Failed"
      default:
        return "Unknown"
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Server className="w-8 h-8 text-blue-600 mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Monolith to Microservices Converter</h1>
                <p className="text-sm text-gray-500">
                  Automatically convert your Node.js monolith to microservices architecture
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: "upload", name: "Upload Project", icon: Upload },
              { id: "analysis", name: "Analysis Results", icon: Eye },
              { id: "results", name: "Conversion Results", icon: Code },
              { id: "projects", name: "All Projects", icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {tab.name}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upload Tab */}
        {activeTab === "upload" && (
          <div className="max-w-2xl mx-auto">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Upload Your Monolithic Project</h2>
              <p className="text-sm text-gray-600 mb-6">
                Upload a ZIP file containing your Node.js monolithic application. The system will analyze your code and
                identify services that can be extracted.
              </p>

              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="mt-4">
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <span className="mt-2 block text-sm font-medium text-gray-900">
                      {uploading ? "Uploading and analyzing..." : "Click to upload or drag and drop"}
                    </span>
                    <span className="mt-1 block text-xs text-gray-500">ZIP files up to 50MB</span>
                  </label>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    accept=".zip"
                    className="sr-only"
                    onChange={handleFileUpload}
                    disabled={uploading}
                  />
                </div>
              </div>

              {uploading && (
                <div className="mt-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                    <div className="flex">
                      <Clock className="h-5 w-5 text-blue-400 animate-spin" />
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-blue-800">Processing your project...</h3>
                        <div className="mt-2 text-sm text-blue-700">
                          <p>Extracting files and analyzing code structure</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Analysis Tab */}
        {activeTab === "analysis" && currentProject && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Analysis Results</h2>

              {/* Services Found */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 mb-3">
                  Services Found ({currentProject.analysis.services.length})
                </h3>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {currentProject.analysis.services.map((service, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{service.name}</h4>
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            service.extractable ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {service.extractable ? "Extractable" : "Keep in Monolith"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        Type: {service.type} | Complexity: {service.complexity}
                      </p>
                      <p className="text-xs text-gray-500">Methods: {service.methods.join(", ")}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dependencies */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 mb-3">
                  Dependencies Found ({currentProject.analysis.dependencies.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {currentProject.analysis.dependencies.map((dep, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                      {dep}
                    </span>
                  ))}
                </div>
              </div>

              {/* Routes */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 mb-3">
                  API Routes Found ({currentProject.analysis.routes.length})
                </h3>
                <div className="space-y-2">
                  {currentProject.analysis.routes.slice(0, 10).map((route, index) => (
                    <div key={index} className="flex items-center space-x-3 text-sm">
                      <span
                        className={`px-2 py-1 text-xs rounded font-mono ${
                          route.method === "GET"
                            ? "bg-green-100 text-green-800"
                            : route.method === "POST"
                              ? "bg-blue-100 text-blue-800"
                              : route.method === "PUT"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-red-100 text-red-800"
                        }`}
                      >
                        {route.method}
                      </span>
                      <span className="font-mono text-gray-700">{route.path}</span>
                      <span className="text-gray-500">({route.filePath})</span>
                    </div>
                  ))}
                  {currentProject.analysis.routes.length > 10 && (
                    <p className="text-sm text-gray-500">
                      ... and {currentProject.analysis.routes.length - 10} more routes
                    </p>
                  )}
                </div>
              </div>

              {/* Convert Button */}
              <div className="flex justify-center">
                <button
                  onClick={() => handleConvert(currentProject.projectId)}
                  disabled={converting}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-6 py-2 rounded-md font-medium flex items-center"
                >
                  {converting ? (
                    <>
                      <Clock className="w-4 h-4 mr-2 animate-spin" />
                      Converting...
                    </>
                  ) : (
                    <>
                      <Code className="w-4 h-4 mr-2" />
                      Convert to Microservices
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results Tab */}
        {activeTab === "results" && currentProject && currentProject.services && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-medium text-gray-900">Conversion Results</h2>
                <button
                  onClick={() => handleDownload(currentProject.projectId, currentProject.name || "project")}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium flex items-center"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Project
                </button>
              </div>

              {/* Generated Services */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 mb-4">
                  Generated Microservices ({currentProject.services.length})
                </h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {currentProject.services.map((service, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{service.name}</h4>
                        <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Port {service.port}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Type: {service.type}</p>
                      <p className="text-xs text-gray-500">Endpoints: {service.methods.length} methods</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {service.methods.map((method, idx) => (
                          <span key={idx} className="px-1 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">
                            {method}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Generated Files */}
              <div className="mb-6">
                <h3 className="text-md font-medium text-gray-900 mb-3">Generated Files & Structure</h3>
                <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm">
                  <div className="space-y-1">
                    <div>📁 converted-project/</div>
                    {currentProject.services.map((service, index) => (
                      <div key={index} className="ml-4">
                        <div>📁 {service.name}/</div>
                        <div className="ml-4 text-gray-600">
                          <div>📄 app.js</div>
                          <div>📄 package.json</div>
                          <div>📄 Dockerfile</div>
                        </div>
                      </div>
                    ))}
                    <div className="ml-4">
                      <div>📁 updated-monolith/</div>
                      <div className="ml-4 text-gray-600">
                        <div>📄 app.js</div>
                        <div>📄 package.json</div>
                        <div>📄 Dockerfile</div>
                      </div>
                    </div>
                    <div className="ml-4 text-gray-600">
                      <div>📄 docker-compose.yml</div>
                      <div>📄 README.md</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Next Steps */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="text-md font-medium text-blue-900 mb-2">Next Steps</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Download the converted project</li>
                  <li>• Review the generated code and modify as needed</li>
                  <li>• Run `docker-compose up --build` to start all services</li>
                  <li>• Test the APIs and add your business logic</li>
                  <li>• Add database connections and error handling</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Projects Tab */}
        {activeTab === "projects" && (
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">All Projects ({projects.length})</h2>
            </div>
            <div className="divide-y divide-gray-200">
              {projects.length === 0 ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  No projects yet. Upload your first monolithic project to get started.
                </div>
              ) : (
                projects.map((project) => (
                  <div key={project.id} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(project.status)}
                        <div>
                          <h3 className="text-sm font-medium text-gray-900">{project.name}</h3>
                          <p className="text-sm text-gray-500">
                            Created: {new Date(project.createdAt).toLocaleDateString()}
                            {project.convertedAt && (
                              <span> • Converted: {new Date(project.convertedAt).toLocaleDateString()}</span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-gray-500">{getStatusText(project.status)}</span>
                        {project.servicesCount > 0 && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                            {project.servicesCount} services
                          </span>
                        )}
                        {project.status === "completed" && (
                          <button
                            onClick={() => handleDownload(project.id, project.name)}
                            className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                          >
                            Download
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
