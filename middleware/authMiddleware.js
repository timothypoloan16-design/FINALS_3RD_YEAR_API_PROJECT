// Initialize the Firebase Admin app before requesting Auth.
require('../configuration/firebaseConfig');

const { getAuth } = require('firebase-admin/auth');

const authenticateUser = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Access denied. Please log in first.'
      });
    }

    const idToken = authHeader.slice('Bearer '.length).trim();

    if (!idToken) {
      return res.status(401).json({
        message: 'Access denied. Please provide a Firebase ID token.'
      });
    }

    // Verify the Firebase ID token using the same Admin app/project
    // initialized by configuration/firebaseConfig.js.
    const decodedToken = await getAuth().verifyIdToken(idToken, true);

    req.user = decodedToken;
    next();
  } catch (error) {
    // Keep detailed diagnostics in the server terminal, not in API responses.
    console.error('Firebase token verification failed:', {
      code: error.code,
      message: error.message
    });

    return res.status(401).json({
      message: 'Invalid or expired token. Please log in again.'
    });
  }
};

module.exports = authenticateUser;
