
const express = require('express');
const router = express.Router();

const genreController = require('../controllers/genreControllers');

// GET all genres
router.get('/', genreController.getAllGenres);

// GET genre by ID
router.get('/:id', genreController.getGenreById);

// ADD genre
router.post('/', genreController.createGenre);

// UPDATE genre
router.put('/:id', genreController.updateGenre);

// DELETE genre
router.delete('/:id', genreController.deleteGenre);

module.exports = router;
