const express = require('express');
const cors = require('cors');
const movieRoutes = require('./routes/movieRoutes');
const genreRoutes = require('./routes/genreRoutes');
const directorRoutes = require('./routes/directorRoutes');
const actorRoutes = require('./routes/actorRoutes');
const movieActorRoutes = require('./routes/movieActorRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const authenticateUser = require('./middleware/authMiddleware');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(cors());

app.get('/', (req, res) => {
  res.json({
    message: 'SIA101 REST API Server is running!',
    status: 'Online'
  });
});


app.use('/api/movies', authenticateUser, movieRoutes);
app.use('/api/genres', authenticateUser, genreRoutes);
app.use('/api/directors', authenticateUser, directorRoutes);
app.use('/api/actors', authenticateUser, actorRoutes);
app.use('/api/movieActors', authenticateUser, movieActorRoutes);
app.use('/api/reviews', authenticateUser, reviewRoutes);
app.use('/api/auth', authRoutes);


app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});