
const express = require('express');
const router = express.Router();

const movieActorController = require('../controllers/movieActorController');

router.get('/', movieActorController.getAllMovieActors);

router.get('/:id', movieActorController.getMovieActorById);

router.post('/', movieActorController.createMovieActor);

router.put('/:id', movieActorController.updateMovieActor);

router.delete('/:id', movieActorController.deleteMovieActor);

module.exports = router;
