
require('../configuration/firebaseConfig');

const { getAuth } = require('firebase-admin/auth');

// LOGOUT USER
exports.logoutUser = async (req, res) => {
  try {
    const uid = req.user.uid;

    await getAuth().revokeRefreshTokens(uid);

    res.status(200).json({
      message: 'Successfully logged out.'
    });

  } catch (error) {
    console.error('Logout error:', error);

    res.status(500).json({
      message: 'Failed to log out.'
    });
  }
};
