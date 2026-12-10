const express = require('express');
const router = express.Router();

const movieController = require('../controllers/movieController');

// GET - Retrieve all movies
router.get('/', movieController.getAllMovies);

// GET - Retrieve a movie by ID
router.get('/:id', movieController.getMovieById);

// POST - Create a new movie
router.post('/', movieController.createMovie);

// PUT - Update a movie
router.put('/:id', movieController.updateMovie);

// DELETE - Delete a movie
router.delete('/:id', movieController.deleteMovie);

module.exports = router;
