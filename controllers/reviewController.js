
const db = require('../configuration/firebaseConfig');

// Find a review by document ID or numeric reviewId
const findReview = async (id) => {
  const docRef = await db.collection('reviews').doc(String(id)).get();

  if (docRef.exists) {
    return docRef;
  }

  const snapshot = await db.collection('reviews')
    .where('reviewId', '==', Number(id))
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  return snapshot.docs[0];
};

// Generate sequential reviewId
const generateReviewId = async () => {
  const collectionRef = db.collection('reviews');
  const counterRef = db.collection('_counters').doc('reviews');

  const counterSnapshot = await counterRef.get();

  let currentId = 0;

  if (counterSnapshot.exists) {
    currentId = counterSnapshot.data().lastId || 0;
  } else {
    const existingRecords = await collectionRef.get();

    existingRecords.forEach((doc) => {
      const id = Number(doc.data().reviewId || doc.id);

      if (Number.isFinite(id) && id > currentId) {
        currentId = id;
      }
    });
  }

  const newId = currentId + 1;

  await counterRef.set({ lastId: newId });

  return newId;
};

// Check if the referenced movie exists
const validateMovie = async (movieId) => {
  const movieRef = await db.collection('movies')
    .doc(String(movieId))
    .get();

  return movieRef.exists;
};

// GET all reviews
exports.getAllReviews = async (req, res) => {
  try {
    const snapshot = await db.collection('reviews').get();

    const reviews = snapshot.docs.map((doc) => ({
      documentId: doc.id,
      ...doc.data()
    }));

    res.status(200).json(reviews);
  } catch (error) {
    console.error('Error getting reviews:', error);
    res.status(500).json({ message: 'Failed to get reviews.' });
  }
};

// GET review by ID
exports.getReviewById = async (req, res) => {
  try {
    const review = await findReview(req.params.id);

    if (!review) {
      return res.status(404).json({
        message: 'Review not found.'
      });
    }

    res.status(200).json({
      documentId: review.id,
      ...review.data()
    });
  } catch (error) {
    console.error('Error getting review:', error);
    res.status(500).json({ message: 'Failed to get review.' });
  }
};

// CREATE review
exports.createReview = async (req, res) => {
  try {
    const {
      movieId,
      reviewerName,
      rating,
      comment,
      reviewDate
    } = req.body;

    if (
      movieId === undefined ||
      !reviewerName ||
      rating === undefined
    ) {
      return res.status(400).json({
        message: 'movieId, reviewerName, and rating are required.'
      });
    }

    if (!Number.isFinite(Number(rating)) ||
        Number(rating) < 0 ||
        Number(rating) > 10) {
      return res.status(400).json({
        message: 'Rating must be a number between 0 and 10.'
      });
    }

    const movieExists = await validateMovie(movieId);

    if (!movieExists) {
      return res.status(400).json({
        message: 'Movie does not exist.'
      });
    }

    const reviewId = await generateReviewId();

    const reviewData = {
      reviewId,
      movieId: Number(movieId),
      reviewerName,
      rating: Number(rating),
      comment: comment || '',
      reviewDate: reviewDate || new Date().toISOString()
    };

    await db.collection('reviews')
      .doc(String(reviewId))
      .create(reviewData);

    res.status(201).json({
      message: 'Review created successfully.',
      data: reviewData
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Failed to create review.' });
  }
};

// UPDATE review
exports.updateReview = async (req, res) => {
  try {
    const review = await findReview(req.params.id);

    if (!review) {
      return res.status(404).json({
        message: 'Review not found.'
      });
    }

    const {
      movieId,
      reviewerName,
      rating,
      comment,
      reviewDate
    } = req.body;

    const updateData = {};

    if (movieId !== undefined) {
      updateData.movieId = Number(movieId);
    }

    if (reviewerName !== undefined) {
      updateData.reviewerName = reviewerName;
    }

    if (rating !== undefined) {
      if (
        !Number.isFinite(Number(rating)) ||
        Number(rating) < 0 ||
        Number(rating) > 10
      ) {
        return res.status(400).json({
          message: 'Rating must be a number between 0 and 10.'
        });
      }

      updateData.rating = Number(rating);
    }

    if (comment !== undefined) {
      updateData.comment = comment;
    }

    if (reviewDate !== undefined) {
      updateData.reviewDate = reviewDate;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: 'No valid fields provided for update.'
      });
    }

    const finalMovieId =
      updateData.movieId ?? review.data().movieId;

    const movieExists = await validateMovie(finalMovieId);

    if (!movieExists) {
      return res.status(400).json({
        message: 'Movie does not exist.'
      });
    }

    await review.ref.update(updateData);

    res.status(200).json({
      message: 'Review updated successfully.',
      data: updateData
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ message: 'Failed to update review.' });
  }
};

// DELETE review
exports.deleteReview = async (req, res) => {
  try {
    const review = await findReview(req.params.id);

    if (!review) {
      return res.status(404).json({
        message: 'Review not found.'
      });
    }

    await review.ref.delete();

    res.status(200).json({
      message: 'Review deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ message: 'Failed to delete review.' });
  }
};
