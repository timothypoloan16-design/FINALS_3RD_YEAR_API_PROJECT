
const express = require('express');
const router = express.Router();

const actorController = require('../controllers/actorController');

// GET all actors
router.get('/', actorController.getAllActors);

// GET actor by ID
router.get('/:id', actorController.getActorById);

// ADD actor
router.post('/', actorController.createActor);

// UPDATE actor
router.put('/:id', actorController.updateActor);

// DELETE actor
router.delete('/:id', actorController.deleteActor);

module.exports = router;
