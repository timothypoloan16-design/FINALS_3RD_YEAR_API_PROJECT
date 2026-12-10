
const express = require('express');
const router = express.Router();

const directorController = require('../controllers/directorController');

// GET all directors
router.get('/', directorController.getAllDirectors);

// GET director by ID
router.get('/:id', directorController.getDirectorById);

// ADD director
router.post('/', directorController.createDirector);

// UPDATE director
router.put('/:id', directorController.updateDirector);

// DELETE director
router.delete('/:id', directorController.deleteDirector);

module.exports = router;
