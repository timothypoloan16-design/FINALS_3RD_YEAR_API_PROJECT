
const db = require('../configuration/firebaseConfig');

// ==========================================
// HELPER: Find director by ID
// ==========================================
const findDirector = async (id) => {

    // Check Firestore document ID
    const directorRef = db.collection('directors').doc(String(id));
    const directorDoc = await directorRef.get();

    if (directorDoc.exists) {
        return directorDoc;
    }

    // Search using directorId field
    const snapshot = await db.collection('directors')
        .where('directorId', '==', Number(id))
        .limit(1)
        .get();

    if (!snapshot.empty) {
        return snapshot.docs[0];
    }

    return null;
};

// ==========================================
// HELPER: Generate sequential director ID
// ==========================================
const generateDirectorId = async () => {

    const counterRef = db.collection('_counters').doc('directors');

    // Find the highest existing director ID
    const existingDirectors = await db.collection('directors').get();

    let maxId = 0;

    existingDirectors.forEach((doc) => {
        const data = doc.data();
        const id = Number(data.directorId || doc.id);

        if (Number.isSafeInteger(id) && id > maxId) {
            maxId = id;
        }
    });

    // Generate ID using Firestore transaction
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
// GET ALL DIRECTORS
// ==========================================
const getAllDirectors = async (req, res) => {

    try {

        const snapshot = await db.collection('directors').get();

        const directors = snapshot.docs.map(doc => ({
            documentId: doc.id,
            ...doc.data()
        }));

        res.status(200).json({
            message: 'Directors retrieved successfully',
            count: directors.length,
            directors: directors
        });

    } catch (error) {

        console.error('Error retrieving directors:', error);

        res.status(500).json({
            message: 'Failed to retrieve directors',
            error: error.message
        });
    }
};

// ==========================================
// GET DIRECTOR BY ID
// ==========================================
const getDirectorById = async (req, res) => {

    try {

        const director = await findDirector(req.params.id);

        if (!director) {
            return res.status(404).json({
                message: 'Director not found'
            });
        }

        res.status(200).json({
            message: 'Director retrieved successfully',
            director: {
                documentId: director.id,
                ...director.data()
            }
        });

    } catch (error) {

        console.error('Error retrieving director:', error);

        res.status(500).json({
            message: 'Failed to retrieve director',
            error: error.message
        });
    }
};

// ==========================================
// ADD DIRECTOR
// ==========================================
const createDirector = async (req, res) => {

    try {

        const {
            firstName,
            lastName,
            nationality,
            birthyear
        } = req.body;

        // Validate required fields
        if (
            typeof firstName !== 'string' ||
            !firstName.trim() ||
            typeof lastName !== 'string' ||
            !lastName.trim()
        ) {
            return res.status(400).json({
                message: 'First name and last name are required'
            });
        }

        // Validate birthyear
        if (
            birthyear !== undefined &&
            birthyear !== null &&
            birthyear !== '' &&
            !Number.isInteger(Number(birthyear))
        ) {
            return res.status(400).json({
                message: 'Birthyear must be a valid number'
            });
        }

        // Generate sequential ID
        const directorId = await generateDirectorId();

        const newDirector = {
            directorId: directorId,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            nationality: nationality || '',
            birthyear:
                birthyear === undefined ||
                birthyear === null ||
                birthyear === ''
                    ? null
                    : Number(birthyear)
        };

        // Save director to Firestore
        await db.collection('directors')
            .doc(String(directorId))
            .create(newDirector);

        res.status(201).json({
            message: 'Director created successfully',
            director: newDirector
        });

    } catch (error) {

        console.error('Error creating director:', error);

        res.status(500).json({
            message: 'Failed to create director',
            error: error.message
        });
    }
};

// ==========================================
// UPDATE DIRECTOR
// ==========================================
const updateDirector = async (req, res) => {

    try {

        const director = await findDirector(req.params.id);

        if (!director) {
            return res.status(404).json({
                message: 'Director not found'
            });
        }

        const allowedFields = [
            'firstName',
            'lastName',
            'nationality',
            'birthyear'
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

        // Validate names
        for (const field of ['firstName', 'lastName']) {

            if (
                updateData[field] !== undefined &&
                (
                    typeof updateData[field] !== 'string' ||
                    !updateData[field].trim()
                )
            ) {
                return res.status(400).json({
                    message: `${field} cannot be empty`
                });
            }

            if (updateData[field] !== undefined) {
                updateData[field] = updateData[field].trim();
            }
        }

        // Validate birthyear
        if (
            updateData.birthyear !== undefined &&
            updateData.birthyear !== null &&
            updateData.birthyear !== '' &&
            !Number.isInteger(Number(updateData.birthyear))
        ) {
            return res.status(400).json({
                message: 'Birthyear must be a valid number'
            });
        }

        if (
            updateData.birthyear !== undefined &&
            updateData.birthyear !== null &&
            updateData.birthyear !== ''
        ) {
            updateData.birthyear = Number(updateData.birthyear);
        }

        if (updateData.birthyear === '') {
            updateData.birthyear = null;
        }

        if (updateData.nationality !== undefined) {
            if (typeof updateData.nationality !== 'string') {
                return res.status(400).json({
                    message: 'Nationality must be a string'
                });
            }

            updateData.nationality = updateData.nationality.trim();
        }

        // Update Firestore document
        await director.ref.update(updateData);

        const updatedDirector = await director.ref.get();

        res.status(200).json({
            message: 'Director updated successfully',
            director: {
                documentId: updatedDirector.id,
                ...updatedDirector.data()
            }
        });

    } catch (error) {

        console.error('Error updating director:', error);

        res.status(500).json({
            message: 'Failed to update director',
            error: error.message
        });
    }
};

// ==========================================
// DELETE DIRECTOR
// ==========================================
const deleteDirector = async (req, res) => {

    try {

        const director = await findDirector(req.params.id);

        if (!director) {
            return res.status(404).json({
                message: 'Director not found'
            });
        }

        // Check if any movies still use this director
        const directorId = director.data().directorId;

        const movies = await db.collection('movies')
            .where('directorId', '==', directorId)
            .limit(1)
            .get();

        if (!movies.empty) {
            return res.status(400).json({
                message: 'Cannot delete director because existing movies are using this director'
            });
        }

        const deletedDirector = {
            documentId: director.id,
            ...director.data()
        };

        // Delete Firestore document
        await director.ref.delete();

        res.status(200).json({
            message: 'Director deleted successfully',
            director: deletedDirector
        });

    } catch (error) {

        console.error('Error deleting director:', error);

        res.status(500).json({
            message: 'Failed to delete director',
            error: error.message
        });
    }
};

// ==========================================
// EXPORT FUNCTIONS
// ==========================================
module.exports = {
    getAllDirectors,
    getDirectorById,
    createDirector,
    updateDirector,
    deleteDirector
};
