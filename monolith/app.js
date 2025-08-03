const express = require("express")
const app = express()
const PORT = 3000

app.use(express.json())

// ===== MONOLITH: All services in one app =====

// User Service (will be extracted)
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
}

// Payment Service (stays in monolith for now)
class PaymentService {
  static payments = [
    { id: 1, userId: 1, amount: 99.99, status: "completed" },
    { id: 2, userId: 2, amount: 149.99, status: "pending" },
  ]

  static getPaymentsByUser(userId) {
    return this.payments.filter((payment) => payment.userId === Number.parseInt(userId))
  }

  static createPayment(paymentData) {
    const newPayment = {
      id: this.payments.length + 1,
      ...paymentData,
      status: "pending",
    }
    this.payments.push(newPayment)
    return newPayment
  }
}

// Order Service (stays in monolith for now)
class OrderService {
  static orders = [
    { id: 1, userId: 1, items: ["laptop", "mouse"], total: 1299.99 },
    { id: 2, userId: 2, items: ["keyboard"], total: 89.99 },
  ]

  static getOrdersByUser(userId) {
    return this.orders.filter((order) => order.userId === Number.parseInt(userId))
  }

  static createOrder(orderData) {
    const newOrder = {
      id: this.orders.length + 1,
      ...orderData,
    }
    this.orders.push(newOrder)
    return newOrder
  }
}

// ===== MONOLITH ROUTES =====

// User routes (direct calls - BEFORE microservice extraction)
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
  const user = UserService.createUser(req.body)
  res.status(201).json(user)
})

// Payment routes
app.get("/api/payments/user/:userId", (req, res) => {
  const payments = PaymentService.getPaymentsByUser(req.params.userId)
  res.json(payments)
})

app.post("/api/payments", (req, res) => {
  const payment = PaymentService.createPayment(req.body)
  res.status(201).json(payment)
})

// Order routes
app.get("/api/orders/user/:userId", (req, res) => {
  const orders = OrderService.getOrdersByUser(req.params.userId)
  res.json(orders)
})

app.post("/api/orders", (req, res) => {
  const order = OrderService.createOrder(req.body)
  res.status(201).json(order)
})

// Combined endpoint showing tight coupling
app.get("/api/users/:id/dashboard", (req, res) => {
  const userId = req.params.id

  // Direct calls within monolith (tight coupling)
  const user = UserService.getUser(userId)
  const payments = PaymentService.getPaymentsByUser(userId)
  const orders = OrderService.getOrdersByUser(userId)

  if (!user) {
    return res.status(404).json({ error: "User not found" })
  }

  res.json({
    user,
    payments,
    orders,
    summary: {
      totalPayments: payments.length,
      totalOrders: orders.length,
      totalSpent: payments.reduce((sum, p) => sum + p.amount, 0),
    },
  })
})

app.listen(PORT, () => {
  console.log(`Monolith running on port ${PORT}`)
})
