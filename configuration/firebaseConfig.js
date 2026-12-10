// Import Firebase Admin SDK
const { initializeApp, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");

// Load Service Account Credentials
const serviceAccount = require("../credentials/serviceAccountKey.json");

// Initialize Firebase Admin
const app = initializeApp({
    credential: cert(serviceAccount)
});

// Initialize Firestore
const db = getFirestore(app);

// Export Firestore Database
module.exports = db;