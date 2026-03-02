/* ==============================
   FAVORITES ROUTES
   ============================== */
const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// GET /api/favorites — Get user's favorites
router.get('/', (req, res) => {
  const user = db.findOne('users', (u) => u.id === req.user.id);
  res.json(user ? user.favorites || [] : []);
});

// POST /api/favorites/toggle/:foodId — Toggle favorite
router.post('/toggle/:foodId', (req, res) => {
  const foodId = parseInt(req.params.foodId);
  const user = db.findOne('users', (u) => u.id === req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  let favorites = user.favorites || [];
  const index = favorites.indexOf(foodId);

  if (index > -1) {
    favorites.splice(index, 1);
  } else {
    favorites.push(foodId);
  }

  db.updateOne('users', (u) => u.id === req.user.id, { favorites });

  res.json({ favorites, toggled: foodId, isFav: index === -1 });
});

// DELETE /api/favorites/clear — Clear all favorites
router.delete('/clear', (req, res) => {
  db.updateOne('users', (u) => u.id === req.user.id, { favorites: [] });
  res.json({ message: 'Favorites cleared', favorites: [] });
});

module.exports = router;
