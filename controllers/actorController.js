
const db = require('../configuration/firebaseConfig');

// ==========================================
// HELPER: Find actor by ID
// ==========================================
const findActor = async (id) => {

    // Check Firestore document ID
    const actorRef = db.collection('actors').doc(String(id));
    const actorDoc = await actorRef.get();

    if (actorDoc.exists) {
        return actorDoc;
    }

    // Search using actorId field
    const snapshot = await db.collection('actors')
        .where('actorId', '==', Number(id))
        .limit(1)
        .get();

    if (!snapshot.empty) {
        return snapshot.docs[0];
    }

    return null;
};

// ==========================================
// HELPER: Generate sequential actor ID
// ==========================================
const generateActorId = async () => {

    const counterRef = db.collection('_counters').doc('actors');

    // Find the highest existing actor ID
    const existingActors = await db.collection('actors').get();

    let maxId = 0;

    existingActors.forEach((doc) => {
        const data = doc.data();
        const id = Number(data.actorId || doc.id);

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
// GET ALL ACTORS
// ==========================================
const getAllActors = async (req, res) => {

    try {

        const snapshot = await db.collection('actors').get();

        const actors = snapshot.docs.map(doc => ({
            documentId: doc.id,
            ...doc.data()
        }));

        res.status(200).json({
            message: 'Actors retrieved successfully',
            count: actors.length,
            actors: actors
        });

    } catch (error) {

        console.error('Error retrieving actors:', error);

        res.status(500).json({
            message: 'Failed to retrieve actors',
            error: error.message
        });
    }
};

// ==========================================
// GET ACTOR BY ID
// ==========================================
const getActorById = async (req, res) => {

    try {

        const actor = await findActor(req.params.id);

        if (!actor) {
            return res.status(404).json({
                message: 'Actor not found'
            });
        }

        res.status(200).json({
            message: 'Actor retrieved successfully',
            actor: {
                documentId: actor.id,
                ...actor.data()
            }
        });

    } catch (error) {

        console.error('Error retrieving actor:', error);

        res.status(500).json({
            message: 'Failed to retrieve actor',
            error: error.message
        });
    }
};

// ==========================================
// ADD ACTOR
// ==========================================
const createActor = async (req, res) => {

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
        const actorId = await generateActorId();

        const newActor = {
            actorId: actorId,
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

        // Save actor to Firestore
        await db.collection('actors')
            .doc(String(actorId))
            .create(newActor);

        res.status(201).json({
            message: 'Actor created successfully',
            actor: newActor
        });

    } catch (error) {

        console.error('Error creating actor:', error);

        res.status(500).json({
            message: 'Failed to create actor',
            error: error.message
        });
    }
};

// ==========================================
// UPDATE ACTOR
// ==========================================
const updateActor = async (req, res) => {

    try {

        const actor = await findActor(req.params.id);

        if (!actor) {
            return res.status(404).json({
                message: 'Actor not found'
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

        // Validate nationality
        if (updateData.nationality !== undefined) {

            if (typeof updateData.nationality !== 'string') {
                return res.status(400).json({
                    message: 'Nationality must be a string'
                });
            }

            updateData.nationality = updateData.nationality.trim();
        }

        // Update Firestore document
        await actor.ref.update(updateData);

        const updatedActor = await actor.ref.get();

        res.status(200).json({
            message: 'Actor updated successfully',
            actor: {
                documentId: updatedActor.id,
                ...updatedActor.data()
            }
        });

    } catch (error) {

        console.error('Error updating actor:', error);

        res.status(500).json({
            message: 'Failed to update actor',
            error: error.message
        });
    }
};

// ==========================================
// DELETE ACTOR
// ==========================================
const deleteActor = async (req, res) => {

    try {

        const actor = await findActor(req.params.id);

        if (!actor) {
            return res.status(404).json({
                message: 'Actor not found'
            });
        }

        // Check if any movieActors records use this actor
        const actorId = actor.data().actorId;

        const movieActors = await db.collection('movieActors')
            .where('actorId', '==', actorId)
            .limit(1)
            .get();

        if (!movieActors.empty) {
            return res.status(400).json({
                message: 'Cannot delete actor because existing movieActors records are using this actor'
            });
        }

        const deletedActor = {
            documentId: actor.id,
            ...actor.data()
        };

        // Delete Firestore document
        await actor.ref.delete();

        res.status(200).json({
            message: 'Actor deleted successfully',
            actor: deletedActor
        });

    } catch (error) {

        console.error('Error deleting actor:', error);

        res.status(500).json({
            message: 'Failed to delete actor',
            error: error.message
        });
    }
};

// ==========================================
// EXPORT FUNCTIONS
// ==========================================
module.exports = {
    getAllActors,
    getActorById,
    createActor,
    updateActor,
    deleteActor
};
