require('dotenv').config({ path: './.env.local' });

// This file is for checking database connection and common project configurations.

// Database connection check (example using Mongoose for MongoDB)
async function checkDatabaseConnection() {
  const mongoose = require('mongoose');
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('MONGODB_URI is not set.');
    return false;
  }

  try {
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Database connection successful.');
    await mongoose.disconnect();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
}

// Check for essential environment variables
function checkEnvironmentVariables() {
  const requiredVars = ['MONGODB_URI', 'NEXTAUTH_URL', 'NEXTAUTH_SECRET']; // Add other required variables here
  let allSet = true;

  requiredVars.forEach(variable => {
    if (!process.env[variable]) {
      console.error(`Environment variable ${variable} is not set.`);
      allSet = false;
    }
  });

  if (allSet) {
    console.log('All essential environment variables are set.');
  } else {
    console.error('Some essential environment variables are missing.');
  }
  return allSet;
}

// Main check function
async function runChecks() {
  console.log('Running database and environment variable checks...');
  const dbConnected = await checkDatabaseConnection();
  const envVarsSet = checkEnvironmentVariables();

  if (dbConnected && envVarsSet) {
    console.log('All checks passed. System should be ready.');
  } else {
    console.error('Some checks failed. Please review the errors above.');
  }
}

// To run this file, you might need to install mongoose: npm install mongoose
// Make sure your .env.local file is correctly configured and accessible.
// You can run this file using Node.js: node db_check.js

runChecks();