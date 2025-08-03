const axios = require("axios")

// Test script to demonstrate monolith vs microservices
async function testMigration() {
  console.log("🚀 Testing Monolith to Microservices Migration\n")

  // Test endpoints
  const endpoints = {
    monolith: "http://localhost:3000",
    userService: "http://localhost:3001",
    updatedMonolith: "http://localhost:3002",
  }

  try {
    console.log("1️⃣ Testing Original Monolith (Direct Calls)")
    console.log("================================================")

    // Test original monolith
    const monolithUsers = await axios.get(`${endpoints.monolith}/api/users`)
    console.log(`✅ Monolith Users: ${monolithUsers.data.length} users found`)

    const monolithDashboard = await axios.get(`${endpoints.monolith}/api/users/1/dashboard`)
    console.log(
      `✅ Monolith Dashboard: User ${monolithDashboard.data.user.name} with ${monolithDashboard.data.summary.totalPayments} payments`,
    )

    console.log("\n2️⃣ Testing User Microservice (Standalone)")
    console.log("=============================================")

    // Test user microservice
    const userServiceHealth = await axios.get(`${endpoints.userService}/health`)
    console.log(`✅ User Service Health: ${userServiceHealth.data.status}`)

    const userServiceUsers = await axios.get(`${endpoints.userService}/api/users`)
    console.log(`✅ User Service Users: ${userServiceUsers.data.length} users found`)

    // Create new user via microservice
    const newUser = await axios.post(`${endpoints.userService}/api/users`, {
      name: "Alice Johnson",
      email: "alice@example.com",
      role: "user",
    })
    console.log(`✅ Created new user: ${newUser.data.name} (ID: ${newUser.data.id})`)

    console.log("\n3️⃣ Testing Updated Monolith (HTTP Calls to User Service)")
    console.log("=========================================================")

    // Test updated monolith
    const updatedMonolithUsers = await axios.get(`${endpoints.updatedMonolith}/api/users`)
    console.log(`✅ Updated Monolith Users: ${updatedMonolithUsers.data.length} users found`)

    const updatedDashboard = await axios.get(`${endpoints.updatedMonolith}/api/users/1/dashboard`)
    console.log(
      `✅ Updated Dashboard: User ${updatedDashboard.data.user.name} with ${updatedDashboard.data.summary.totalPayments} payments`,
    )

    console.log("\n4️⃣ Comparing Performance")
    console.log("=========================")

    // Performance comparison
    const startMonolith = Date.now()
    await axios.get(`${endpoints.monolith}/api/users/1/dashboard`)
    const monolithTime = Date.now() - startMonolith

    const startMicroservices = Date.now()
    await axios.get(`${endpoints.updatedMonolith}/api/users/1/dashboard`)
    const microservicesTime = Date.now() - startMicroservices

    console.log(`📊 Monolith response time: ${monolithTime}ms`)
    console.log(`📊 Microservices response time: ${microservicesTime}ms`)
    console.log(`📊 Overhead: ${microservicesTime - monolithTime}ms (network calls)`)

    console.log("\n✅ Migration test completed successfully!")
    console.log("\n📋 Summary:")
    console.log("- Original monolith uses direct function calls")
    console.log("- User service runs independently")
    console.log("- Updated monolith communicates via HTTP")
    console.log("- Services can be scaled independently")
  } catch (error) {
    console.error("❌ Test failed:", error.message)
    console.log("\n💡 Make sure all services are running:")
    console.log("   docker-compose up --build")
  }
}

// Run the test
testMigration()
