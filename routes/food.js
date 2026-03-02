/* ==============================
   FOOD ROUTES
   ============================== */
const express = require('express');
const db = require('../db');

const router = express.Router();

// GET /api/food — Get all food items
router.get('/', (req, res) => {
  const items = db.read('food');
  res.json(items);
});

// GET /api/food/:id — Get single food item
router.get('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const item = db.findOne('food', (f) => f.id === id);

  if (!item) {
    return res.status(404).json({ error: 'Food item not found' });
  }

  res.json(item);
});

module.exports = router;
