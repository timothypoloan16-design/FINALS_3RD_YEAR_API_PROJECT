
const express = require('express');
const router = express.Router();

const authenticateUser = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');

router.post('/logout', authenticateUser, authController.logoutUser);

module.exports = router;
