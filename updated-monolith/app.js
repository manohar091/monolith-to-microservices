const express = require("express")
const axios = require("axios")
const app = express()
const PORT = 3000

app.use(express.json())

// Configuration for microservices
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || "http://localhost:3001"

// ===== UPDATED MONOLITH: Uses HTTP calls for User operations =====

// Payment Service (still in monolith)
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

// Order Service (still in monolith)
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

// ===== HTTP CLIENT FOR USER SERVICE =====
class UserServiceClient {
  static async getUser(id) {
    try {
      const response = await axios.get(`${USER_SERVICE_URL}/api/users/${id}`)
      return response.data
    } catch (error) {
      if (error.response?.status === 404) {
        return null
      }
      throw new Error(`User service error: ${error.message}`)
    }
  }

  static async getAllUsers() {
    try {
      const response = await axios.get(`${USER_SERVICE_URL}/api/users`)
      return response.data
    } catch (error) {
      throw new Error(`User service error: ${error.message}`)
    }
  }

  static async createUser(userData) {
    try {
      const response = await axios.post(`${USER_SERVICE_URL}/api/users`, userData)
      return response.data
    } catch (error) {
      throw new Error(`User service error: ${error.message}`)
    }
  }
}

// ===== UPDATED MONOLITH ROUTES =====

// User routes (now proxy to microservice)
app.get("/api/users", async (req, res) => {
  try {
    const users = await UserServiceClient.getAllUsers()
    res.json(users)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get("/api/users/:id", async (req, res) => {
  try {
    const user = await UserServiceClient.getUser(req.params.id)
    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }
    res.json(user)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.post("/api/users", async (req, res) => {
  try {
    const user = await UserServiceClient.createUser(req.body)
    res.status(201).json(user)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Payment routes (unchanged)
app.get("/api/payments/user/:userId", (req, res) => {
  const payments = PaymentService.getPaymentsByUser(req.params.userId)
  res.json(payments)
})

app.post("/api/payments", (req, res) => {
  const payment = PaymentService.createPayment(req.body)
  res.status(201).json(payment)
})

// Order routes (unchanged)
app.get("/api/orders/user/:userId", (req, res) => {
  const orders = OrderService.getOrdersByUser(req.params.userId)
  res.json(orders)
})

app.post("/api/orders", (req, res) => {
  const order = OrderService.createOrder(req.body)
  res.status(201).json(order)
})

// Updated dashboard endpoint (now uses HTTP call for user data)
app.get("/api/users/:id/dashboard", async (req, res) => {
  const userId = req.params.id

  try {
    // HTTP call to User Service (loose coupling)
    const user = await UserServiceClient.getUser(userId)

    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }

    // Direct calls for services still in monolith
    const payments = PaymentService.getPaymentsByUser(userId)
    const orders = OrderService.getOrdersByUser(userId)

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
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.listen(PORT, () => {
  console.log(`Updated Monolith running on port ${PORT}`)
  console.log(`User Service URL: ${USER_SERVICE_URL}`)
})
