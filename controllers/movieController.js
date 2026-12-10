
const db = require('../configuration/firebaseConfig');

// ==========================================
// HELPER: Get movie by ID
// ==========================================
const findMovie = async (id) => {
  // First, check if the document ID matches
  let movieRef = db.collection('movies').doc(String(id));
  let movieDoc = await movieRef.get();

  if (movieDoc.exists) {
    return movieDoc;
  }

  // If not found, search using movieId field
  const snapshot = await db.collection('movies')
    .where('movieId', '==', Number(id))
    .limit(1)
    .get();

  if (!snapshot.empty) {
    return snapshot.docs[0];
  }

  return null;
};

// ==========================================
// HELPER: Generate sequential movie ID
// ==========================================
const generateMovieId = async () => {
  const counterRef = db.collection('_counters').doc('movies');

  // Find the largest existing movieId when initializing
  const existingMovies = await db.collection('movies').get();

  let maxId = 0;

  existingMovies.forEach((doc) => {
    const data = doc.data();
    const id = Number(data.movieId || doc.id);

    if (Number.isSafeInteger(id) && id > maxId) {
      maxId = id;
    }
  });

  // Use a transaction to safely increment the counter
  return await db.runTransaction(async (transaction) => {
    const counterDoc = await transaction.get(counterRef);

    let nextId;

    if (counterDoc.exists) {
      nextId = Number(counterDoc.data().lastId) + 1;
    } else {
      nextId = maxId + 1;
    }

    transaction.set(counterRef, {
      lastId: nextId
    });

    return nextId;
  });
};

// ==========================================
// HELPER: Validate genre and director
// ==========================================
const validateReferences = async (data) => {

  if (data.genreId !== undefined) {
    const genre = await db.collection('genres')
      .doc(String(data.genreId))
      .get();

    if (!genre.exists) {
      return 'Genre does not exist';
    }
  }

  if (data.directorId !== undefined) {
    const director = await db.collection('directors')
      .doc(String(data.directorId))
      .get();

    if (!director.exists) {
      return 'Director does not exist';
    }
  }

  return null;
};

// ==========================================
// GET ALL MOVIES
// ==========================================
const getAllMovies = async (req, res) => {
  try {

    const snapshot = await db.collection('movies').get();

    const movies = snapshot.docs.map(doc => ({
      documentId: doc.id,
      ...doc.data()
    }));

    res.status(200).json({
      message: 'Movies retrieved successfully',
      count: movies.length,
      movies: movies
    });

  } catch (error) {
    console.error('Error retrieving movies:', error);

    res.status(500).json({
      message: 'Failed to retrieve movies',
      error: error.message
    });
  }
};

// ==========================================
// GET MOVIE BY ID
// ==========================================
const getMovieById = async (req, res) => {
  try {

    const movie = await findMovie(req.params.id);

    if (!movie) {
      return res.status(404).json({
        message: 'Movie not found'
      });
    }

    res.status(200).json({
      message: 'Movie retrieved successfully',
      movie: {
        documentId: movie.id,
        ...movie.data()
      }
    });

  } catch (error) {
    console.error('Error retrieving movie:', error);

    res.status(500).json({
      message: 'Failed to retrieve movie',
      error: error.message
    });
  }
};

// ==========================================
// ADD MOVIE
// ==========================================
const createMovie = async (req, res) => {
  try {

    const {
      title,
      description,
      releaseYear,
      genreId,
      directorId,
      duration,
      rating,
      receivedOscar,
      posterURL
    } = req.body;

    // Check required fields
    if (!title || releaseYear === undefined || releaseYear === null) {
      return res.status(400).json({
        message: 'Title and releaseYear are required'
      });
    }

    // Validate numeric fields
    if (
      !Number.isFinite(Number(releaseYear)) ||
      (duration !== undefined && !Number.isFinite(Number(duration))) ||
      (rating !== undefined && !Number.isFinite(Number(rating)))
    ) {
      return res.status(400).json({
        message: 'Release year, duration, and rating must be numeric'
      });
    }

    // Validate Oscar field
    if (
      receivedOscar !== undefined &&
      typeof receivedOscar !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'receivedOscar must be true or false'
      });
    }

    // Validate genre and director
    const referenceError = await validateReferences({
      genreId,
      directorId
    });

    if (referenceError) {
      return res.status(400).json({
        message: referenceError
      });
    }

    // Generate sequential ID
    const movieId = await generateMovieId();

    const newMovie = {
      movieId,
      title,
      description: description || '',
      releaseYear: Number(releaseYear),
      genreId: genreId || null,
      directorId: directorId || null,
      duration: duration === undefined ? null : Number(duration),
      rating: rating === undefined ? null : Number(rating),
      receivedOscar: receivedOscar === undefined ? false : receivedOscar,
      posterURL: posterURL || ''
    };

    // Save to Firestore
    await db.collection('movies')
      .doc(String(movieId))
      .create(newMovie);

    res.status(201).json({
      message: 'Movie created successfully',
      movie: newMovie
    });

  } catch (error) {
    console.error('Error creating movie:', error);

    res.status(500).json({
      message: 'Failed to create movie',
      error: error.message
    });
  }
};

// ==========================================
// UPDATE MOVIE
// ==========================================
const updateMovie = async (req, res) => {
  try {

    const movie = await findMovie(req.params.id);

    if (!movie) {
      return res.status(404).json({
        message: 'Movie not found'
      });
    }

    const allowedFields = [
      'title',
      'description',
      'releaseYear',
      'genreId',
      'directorId',
      'duration',
      'rating',
      'receivedOscar',
      'posterURL'
    ];

    const updateData = {};

    // Only allow specified fields
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: 'Please provide at least one field to update'
      });
    }

    // Validate numeric fields
    for (const field of ['releaseYear', 'duration', 'rating']) {
      if (
        updateData[field] !== undefined &&
        updateData[field] !== null &&
        !Number.isFinite(Number(updateData[field]))
      ) {
        return res.status(400).json({
          message: `${field} must be numeric`
        });
      }
    }

    // Convert numeric values
    for (const field of ['releaseYear', 'duration', 'rating']) {
      if (updateData[field] !== undefined && updateData[field] !== null) {
        updateData[field] = Number(updateData[field]);
      }
    }

    // Validate Oscar field
    if (
      updateData.receivedOscar !== undefined &&
      typeof updateData.receivedOscar !== 'boolean'
    ) {
      return res.status(400).json({
        message: 'receivedOscar must be true or false'
      });
    }

    // Validate references
    const referenceError = await validateReferences(updateData);

    if (referenceError) {
      return res.status(400).json({
        message: referenceError
      });
    }

    // Update Firestore document
    await movie.ref.update(updateData);

    const updatedMovie = await movie.ref.get();

    res.status(200).json({
      message: 'Movie updated successfully',
      movie: {
        documentId: updatedMovie.id,
        ...updatedMovie.data()
      }
    });

  } catch (error) {
    console.error('Error updating movie:', error);

    res.status(500).json({
      message: 'Failed to update movie',
      error: error.message
    });
  }
};

// ==========================================
// DELETE MOVIE
// ==========================================
const deleteMovie = async (req, res) => {
  try {

    const movie = await findMovie(req.params.id);

    if (!movie) {
      return res.status(404).json({
        message: 'Movie not found'
      });
    }

    const deletedMovie = {
      documentId: movie.id,
      ...movie.data()
    };

    await movie.ref.delete();

    res.status(200).json({
      message: 'Movie deleted successfully',
      movie: deletedMovie
    });

  } catch (error) {
    console.error('Error deleting movie:', error);

    res.status(500).json({
      message: 'Failed to delete movie',
      error: error.message
    });
  }
};

// ==========================================
// EXPORT FUNCTIONS
// ==========================================
module.exports = {
  getAllMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie
};
