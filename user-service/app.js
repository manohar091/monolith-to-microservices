const express = require("express")
const app = express()
const PORT = 3001

app.use(express.json())

// ===== EXTRACTED USER MICROSERVICE =====

class UserService {
  static users = [
    { id: 1, name: "John Doe", email: "john@example.com", role: "admin" },
    { id: 2, name: "Jane Smith", email: "jane@example.com", role: "user" },
    { id: 3, name: "Bob Wilson", email: "bob@example.com", role: "user" },
  ]

  static getUser(id) {
    return this.users.find((user) => user.id === Number.parseInt(id))
  }

  static getAllUsers() {
    return this.users
  }

  static createUser(userData) {
    const newUser = {
      id: this.users.length + 1,
      ...userData,
    }
    this.users.push(newUser)
    return newUser
  }

  static updateUser(id, userData) {
    const userIndex = this.users.findIndex((user) => user.id === Number.parseInt(id))
    if (userIndex === -1) return null

    this.users[userIndex] = { ...this.users[userIndex], ...userData }
    return this.users[userIndex]
  }

  static deleteUser(id) {
    const userIndex = this.users.findIndex((user) => user.id === Number.parseInt(id))
    if (userIndex === -1) return false

    this.users.splice(userIndex, 1)
    return true
  }
}

// ===== USER SERVICE API ROUTES =====

app.get("/health", (req, res) => {
  res.json({ status: "healthy", service: "user-service" })
})

app.get("/api/users", (req, res) => {
  const users = UserService.getAllUsers()
  res.json(users)
})

app.get("/api/users/:id", (req, res) => {
  const user = UserService.getUser(req.params.id)
  if (!user) {
    return res.status(404).json({ error: "User not found" })
  }
  res.json(user)
})

app.post("/api/users", (req, res) => {
  const { name, email, role } = req.body

  if (!name || !email) {
    return res.status(400).json({ error: "Name and email are required" })
  }

  const user = UserService.createUser({ name, email, role: role || "user" })
  res.status(201).json(user)
})

app.put("/api/users/:id", (req, res) => {
  const user = UserService.updateUser(req.params.id, req.body)
  if (!user) {
    return res.status(404).json({ error: "User not found" })
  }
  res.json(user)
})

app.delete("/api/users/:id", (req, res) => {
  const deleted = UserService.deleteUser(req.params.id)
  if (!deleted) {
    return res.status(404).json({ error: "User not found" })
  }
  res.status(204).send()
})

app.listen(PORT, () => {
  console.log(`User Service running on port ${PORT}`)
})
