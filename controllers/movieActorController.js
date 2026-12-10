
const db = require('../configuration/firebaseConfig');

// Find a movie-actor record by document ID or numeric movieActorId
const findMovieActor = async (id) => {
  let docRef = await db.collection('movieActors').doc(String(id)).get();

  if (docRef.exists) {
    return docRef;
  }

  const snapshot = await db.collection('movieActors')
    .where('movieActorId', '==', Number(id))
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0];
};

// Generate sequential movieActorId
const generateMovieActorId = async () => {
  const collectionRef = db.collection('movieActors');
  const counterRef = db.collection('_counters').doc('movieActors');

  const counterSnapshot = await counterRef.get();

  let currentId = 0;

  if (counterSnapshot.exists) {
    currentId = counterSnapshot.data().lastId || 0;
  } else {
    const existingRecords = await collectionRef.get();

    existingRecords.forEach((doc) => {
      const id = Number(doc.data().movieActorId || doc.id);

      if (Number.isFinite(id) && id > currentId) {
        currentId = id;
      }
    });
  }

  const newId = currentId + 1;

  await counterRef.set({ lastId: newId });

  return newId;
};

// Check if referenced movie and actor exist
const validateReferences = async (movieId, actorId) => {
  const movieRef = await db.collection('movies')
    .doc(String(movieId))
    .get();

  if (!movieRef.exists) {
    return 'Movie does not exist.';
  }

  const actorRef = await db.collection('actors')
    .doc(String(actorId))
    .get();

  if (!actorRef.exists) {
    return 'Actor does not exist.';
  }

  return null;
};

// GET all movie-actor records
exports.getAllMovieActors = async (req, res) => {
  try {
    const snapshot = await db.collection('movieActors').get();

    const movieActors = snapshot.docs.map((doc) => ({
      documentId: doc.id,
      ...doc.data()
    }));

    res.status(200).json(movieActors);
  } catch (error) {
    console.error('Error getting movie actors:', error);
    res.status(500).json({ message: 'Failed to get movie actors.' });
  }
};

// GET movie-actor record by ID
exports.getMovieActorById = async (req, res) => {
  try {
    const movieActor = await findMovieActor(req.params.id);

    if (!movieActor) {
      return res.status(404).json({
        message: 'Movie-actor record not found.'
      });
    }

    res.status(200).json({
      documentId: movieActor.id,
      ...movieActor.data()
    });
  } catch (error) {
    console.error('Error getting movie-actor record:', error);
    res.status(500).json({ message: 'Failed to get movie-actor record.' });
  }
};

// CREATE movie-actor record
exports.createMovieActor = async (req, res) => {
  try {
    const { movieId, actorId, characterName } = req.body;

    if (movieId === undefined || actorId === undefined) {
      return res.status(400).json({
        message: 'movieId and actorId are required.'
      });
    }

    const referenceError = await validateReferences(movieId, actorId);

    if (referenceError) {
      return res.status(400).json({ message: referenceError });
    }

    const movieActorId = await generateMovieActorId();

    const movieActorData = {
      movieActorId,
      movieId: Number(movieId),
      actorId: Number(actorId),
      characterName: characterName || ''
    };

    await db.collection('movieActors')
      .doc(String(movieActorId))
      .create(movieActorData);

    res.status(201).json({
      message: 'Movie-actor record created successfully.',
      data: movieActorData
    });
  } catch (error) {
    console.error('Error creating movie-actor record:', error);
    res.status(500).json({ message: 'Failed to create movie-actor record.' });
  }
};

// UPDATE movie-actor record
exports.updateMovieActor = async (req, res) => {
  try {
    const movieActor = await findMovieActor(req.params.id);

    if (!movieActor) {
      return res.status(404).json({
        message: 'Movie-actor record not found.'
      });
    }

    const { movieId, actorId, characterName } = req.body;
    const updateData = {};

    if (movieId !== undefined) {
      updateData.movieId = Number(movieId);
    }

    if (actorId !== undefined) {
      updateData.actorId = Number(actorId);
    }

    if (characterName !== undefined) {
      updateData.characterName = characterName;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: 'No valid fields provided for update.'
      });
    }

    const finalMovieId = updateData.movieId ?? movieActor.data().movieId;
    const finalActorId = updateData.actorId ?? movieActor.data().actorId;

    const referenceError = await validateReferences(
      finalMovieId,
      finalActorId
    );

    if (referenceError) {
      return res.status(400).json({ message: referenceError });
    }

    await movieActor.ref.update(updateData);

    res.status(200).json({
      message: 'Movie-actor record updated successfully.',
      data: updateData
    });
  } catch (error) {
    console.error('Error updating movie-actor record:', error);
    res.status(500).json({ message: 'Failed to update movie-actor record.' });
  }
};

// DELETE movie-actor record
exports.deleteMovieActor = async (req, res) => {
  try {
    const movieActor = await findMovieActor(req.params.id);

    if (!movieActor) {
      return res.status(404).json({
        message: 'Movie-actor record not found.'
      });
    }

    await movieActor.ref.delete();

    res.status(200).json({
      message: 'Movie-actor record deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting movie-actor record:', error);
    res.status(500).json({ message: 'Failed to delete movie-actor record.' });
  }
};
