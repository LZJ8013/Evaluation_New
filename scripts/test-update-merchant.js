const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env.local') }); // Ensure correct path for .env.local
const { MongoClient, ObjectId } = require('mongodb');
// Using ts-node, so we should be able to require .ts files directly.
const { updateMerchant, getMerchantByMerchantNumber, getMerchantById } = require('../src/lib/merchants.ts'); 
// const { connectDB, getDb } = require('../src/lib/db.ts'); // Commented out to isolate module loading issues

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB;
const MERCHANT_NUMBER_TO_TEST = 'M25050139';

async function main() {
  if (!MONGODB_URI || !MONGODB_DB) {
    console.error('MongoDB URI or DB name is not defined in .env.local. Make sure .env.local is in the parent directory.');
    return;
  }

  let client;
  try {
    // Establish a direct connection for this script if connectDB/getDb isn't directly usable or for clarity
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(MONGODB_DB);
    console.log('Connected to MongoDB for test script.');

    // Pass the db instance to functions if they expect it, or ensure they establish their own connection.
    // For this example, assuming functions from merchants.ts handle their own DB connection via a shared mechanism.

    console.log(`Attempting to find merchant by number: ${MERCHANT_NUMBER_TO_TEST}`);
    const merchant = await getMerchantByMerchantNumber(MERCHANT_NUMBER_TO_TEST);

    if (!merchant) {
      console.error(`Merchant ${MERCHANT_NUMBER_TO_TEST} not found.`);
      return;
    }

    const merchantId = merchant._id.toString();
    console.log(`Found merchant. ID: ${merchantId}, Current foodInvolvement: ${merchant.foodInvolvement}`);

    const updateData = { foodInvolvement: '是' };
    console.log(`Attempting to update merchant ${merchantId} with data:`, JSON.stringify(updateData, null, 2));

    await updateMerchant(merchantId, updateData);
    console.log('Update function called.');

    console.log('Fetching merchant data after update attempt...');
    const updatedMerchant = await getMerchantById(merchantId);

    if (updatedMerchant) {
      console.log(`Merchant data after update attempt for ID ${merchantId}:`);
      console.log(JSON.stringify(updatedMerchant, null, 2));
      console.log(`FoodInvolvement after update: ${updatedMerchant.foodInvolvement}`);
      if (updatedMerchant.foodInvolvement === '是') {
        console.log('SUCCESS: foodInvolvement was updated to "是"!');
      } else {
        console.error('FAILURE: foodInvolvement was NOT updated to "是". Current value:', updatedMerchant.foodInvolvement);
      }
    } else {
      console.error(`Merchant ${merchantId} could not be fetched after update attempt.`);
    }

  } catch (error) {
    console.error('Error during test script execution:', error);
  } finally {
    if (client) {
      await client.close();
      console.log('MongoDB connection closed for test script.');
    }
    // If your lib/db.js manages a global connection, ensure it's closed if necessary, or rely on its own management.
  }
}

main();