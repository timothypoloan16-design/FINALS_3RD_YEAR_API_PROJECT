
const db = require('../configuration/firebaseConfig');

// ==========================================
// HELPER: Find genre by ID
// ==========================================
const findGenre = async (id) => {

    // Check Firestore document ID
    const genreRef = db.collection('genres').doc(String(id));
    const genreDoc = await genreRef.get();

    if (genreDoc.exists) {
        return genreDoc;
    }

    // Search using genreId field
    const snapshot = await db.collection('genres')
        .where('genreId', '==', Number(id))
        .limit(1)
        .get();

    if (!snapshot.empty) {
        return snapshot.docs[0];
    }

    return null;
};

// ==========================================
// HELPER: Generate sequential genre ID
// ==========================================
const generateGenreId = async () => {

    const counterRef = db.collection('_counters').doc('genres');

    // Get existing genres to find the highest ID
    const existingGenres = await db.collection('genres').get();

    let maxId = 0;

    existingGenres.forEach((doc) => {
        const data = doc.data();
        const id = Number(data.genreId || doc.id);

        if (Number.isSafeInteger(id) && id > maxId) {
            maxId = id;
        }
    });

    // Increment ID using Firestore transaction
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
// GET ALL GENRES
// ==========================================
const getAllGenres = async (req, res) => {

    try {

        const snapshot = await db.collection('genres').get();

        const genres = snapshot.docs.map(doc => ({
            documentId: doc.id,
            ...doc.data()
        }));

        res.status(200).json({
            message: 'Genres retrieved successfully',
            count: genres.length,
            genres: genres
        });

    } catch (error) {

        console.error('Error retrieving genres:', error);

        res.status(500).json({
            message: 'Failed to retrieve genres',
            error: error.message
        });
    }
};

// ==========================================
// GET GENRE BY ID
// ==========================================
const getGenreById = async (req, res) => {

    try {

        const genre = await findGenre(req.params.id);

        if (!genre) {
            return res.status(404).json({
                message: 'Genre not found'
            });
        }

        res.status(200).json({
            message: 'Genre retrieved successfully',
            genre: {
                documentId: genre.id,
                ...genre.data()
            }
        });

    } catch (error) {

        console.error('Error retrieving genre:', error);

        res.status(500).json({
            message: 'Failed to retrieve genre',
            error: error.message
        });
    }
};

// ==========================================
// ADD GENRE
// ==========================================
const createGenre = async (req, res) => {

    try {

        const { genreName, description } = req.body;

        // Validate required field
        if (!genreName || !genreName.trim()) {
            return res.status(400).json({
                message: 'Genre name is required'
            });
        }

        // Generate sequential ID
        const genreId = await generateGenreId();

        const newGenre = {
            genreId: genreId,
            genreName: genreName.trim(),
            description: description || ''
        };

        // Save genre to Firestore
        await db.collection('genres')
            .doc(String(genreId))
            .create(newGenre);

        res.status(201).json({
            message: 'Genre created successfully',
            genre: newGenre
        });

    } catch (error) {

        console.error('Error creating genre:', error);

        res.status(500).json({
            message: 'Failed to create genre',
            error: error.message
        });
    }
};

// ==========================================
// UPDATE GENRE
// ==========================================
const updateGenre = async (req, res) => {

    try {

        const genre = await findGenre(req.params.id);

        if (!genre) {
            return res.status(404).json({
                message: 'Genre not found'
            });
        }

        const allowedFields = [
            'genreName',
            'description'
        ];

        const updateData = {};

        // Only allow valid fields
        allowedFields.forEach(field => {

            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }

        });

        // Check if there is something to update
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                message: 'Please provide at least one field to update'
            });
        }

        // Validate genreName
        if (
            updateData.genreName !== undefined &&
            (
                typeof updateData.genreName !== 'string' ||
                !updateData.genreName.trim()
            )
        ) {
            return res.status(400).json({
                message: 'Genre name cannot be empty'
            });
        }

        if (updateData.genreName !== undefined) {
            updateData.genreName = updateData.genreName.trim();
        }

        // Update Firestore document
        await genre.ref.update(updateData);

        const updatedGenre = await genre.ref.get();

        res.status(200).json({
            message: 'Genre updated successfully',
            genre: {
                documentId: updatedGenre.id,
                ...updatedGenre.data()
            }
        });

    } catch (error) {

        console.error('Error updating genre:', error);

        res.status(500).json({
            message: 'Failed to update genre',
            error: error.message
        });
    }
};

// ==========================================
// DELETE GENRE
// ==========================================
const deleteGenre = async (req, res) => {

    try {

        const genre = await findGenre(req.params.id);

        if (!genre) {
            return res.status(404).json({
                message: 'Genre not found'
            });
        }

        const deletedGenre = {
            documentId: genre.id,
            ...genre.data()
        };

        // Delete Firestore document
        await genre.ref.delete();

        res.status(200).json({
            message: 'Genre deleted successfully',
            genre: deletedGenre
        });

    } catch (error) {

        console.error('Error deleting genre:', error);

        res.status(500).json({
            message: 'Failed to delete genre',
            error: error.message
        });
    }
};

// ==========================================
// EXPORT FUNCTIONS
// ==========================================
module.exports = {
    getAllGenres,
    getGenreById,
    createGenre,
    updateGenre,
    deleteGenre
};
