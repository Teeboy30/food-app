/* ==============================
   CART ROUTES
   ============================== */
const express = require('express');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All cart routes require authentication
router.use(authMiddleware);

// GET /api/cart — Get user's cart
router.get('/', (req, res) => {
  const cart = db.findOne('carts', (c) => c.userId === req.user.id);
  res.json(cart ? cart.items : []);
});

// POST /api/cart/add — Add item to cart
router.post('/add', (req, res) => {
  const { foodId, qty = 1 } = req.body;

  if (!foodId) {
    return res.status(400).json({ error: 'foodId is required' });
  }

  // Verify food item exists
  const food = db.findOne('food', (f) => f.id === foodId);
  if (!food) {
    return res.status(404).json({ error: 'Food item not found' });
  }

  let cart = db.findOne('carts', (c) => c.userId === req.user.id);

  if (!cart) {
    cart = { userId: req.user.id, items: [], updatedAt: new Date().toISOString() };
  }

  const existingItem = cart.items.find((i) => i.foodId === foodId);
  if (existingItem) {
    existingItem.qty += qty;
  } else {
    cart.items.push({ foodId, qty });
  }

  cart.updatedAt = new Date().toISOString();
  db.upsertOne('carts', (c) => c.userId === req.user.id, cart);

  res.json({ message: 'Item added to cart', items: cart.items });
});

// PUT /api/cart/update — Update item quantity
router.put('/update', (req, res) => {
  const { foodId, qty } = req.body;

  if (!foodId || qty === undefined) {
    return res.status(400).json({ error: 'foodId and qty are required' });
  }

  const cart = db.findOne('carts', (c) => c.userId === req.user.id);
  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  const item = cart.items.find((i) => i.foodId === foodId);
  if (!item) {
    return res.status(404).json({ error: 'Item not in cart' });
  }

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => i.foodId !== foodId);
  } else {
    item.qty = qty;
  }

  cart.updatedAt = new Date().toISOString();
  db.upsertOne('carts', (c) => c.userId === req.user.id, cart);

  res.json({ message: 'Cart updated', items: cart.items });
});

// DELETE /api/cart/remove/:foodId — Remove item from cart
router.delete('/remove/:foodId', (req, res) => {
  const foodId = parseInt(req.params.foodId);
  const cart = db.findOne('carts', (c) => c.userId === req.user.id);

  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  cart.items = cart.items.filter((i) => i.foodId !== foodId);
  cart.updatedAt = new Date().toISOString();
  db.upsertOne('carts', (c) => c.userId === req.user.id, cart);

  res.json({ message: 'Item removed', items: cart.items });
});

// DELETE /api/cart/clear — Clear entire cart
router.delete('/clear', (req, res) => {
  db.upsertOne('carts', (c) => c.userId === req.user.id, {
    userId: req.user.id,
    items: [],
    updatedAt: new Date().toISOString(),
  });

  res.json({ message: 'Cart cleared', items: [] });
});

module.exports = router;
