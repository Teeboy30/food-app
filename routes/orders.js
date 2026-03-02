/* ==============================
   ORDER ROUTES
   ============================== */
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// POST /api/orders — Place a new order
router.post('/', (req, res) => {
  const { paymentId, deliveryAddress } = req.body;

  // Get user's cart
  const cart = db.findOne('carts', (c) => c.userId === req.user.id);
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  // Build order items with full details
  const foodItems = db.read('food');
  const orderItems = cart.items.map((cartItem) => {
    const food = foodItems.find((f) => f.id === cartItem.foodId);
    return {
      foodId: cartItem.foodId,
      name: food ? food.name : 'Unknown',
      price: food ? food.price : 0,
      currency: food ? food.currency : '$',
      qty: cartItem.qty,
    };
  });

  const total = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);

  const order = {
    id: uuidv4(),
    userId: req.user.id,
    items: orderItems,
    total,
    status: 'confirmed',
    paymentId: paymentId || 'mock_' + uuidv4().slice(0, 8),
    deliveryAddress: deliveryAddress || 'Default Address',
    createdAt: new Date().toISOString(),
  };

  db.insertOne('orders', order);

  // Clear cart after order
  db.upsertOne('carts', (c) => c.userId === req.user.id, {
    userId: req.user.id,
    items: [],
    updatedAt: new Date().toISOString(),
  });

  console.log('');
  console.log('═══════════════════════════════════════');
  console.log(`  🎉 NEW ORDER: ${order.id.slice(0, 8)}`);
  console.log(`  👤 User: ${req.user.name}`);
  console.log(`  💰 Total: $${total.toFixed(2)}`);
  console.log(`  📦 Items: ${orderItems.length}`);
  console.log('═══════════════════════════════════════');
  console.log('');

  res.json({ message: 'Order placed successfully', order });
});

// GET /api/orders — Get user's order history
router.get('/', (req, res) => {
  const orders = db.read('orders').filter((o) => o.userId === req.user.id);
  // Sort by date, newest first
  orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

// GET /api/orders/:id — Get single order
router.get('/:id', (req, res) => {
  const order = db.findOne(
    'orders',
    (o) => o.id === req.params.id && o.userId === req.user.id
  );

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json(order);
});

module.exports = router;
