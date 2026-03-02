/* ==============================
   PAYMENT ROUTES (MOCK)
   ============================== */
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// POST /api/payment/create-intent — Create a mock payment intent
router.post('/create-intent', (req, res) => {
  const { amount } = req.body;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid amount is required' });
  }

  // Simulate payment intent creation
  const paymentIntent = {
    id: 'pi_mock_' + uuidv4().slice(0, 12),
    amount,
    currency: 'usd',
    status: 'requires_confirmation',
    createdAt: new Date().toISOString(),
  };

  console.log('');
  console.log('═══════════════════════════════════════');
  console.log(`  💳 Payment Intent Created`);
  console.log(`  ID: ${paymentIntent.id}`);
  console.log(`  Amount: $${amount.toFixed(2)}`);
  console.log('═══════════════════════════════════════');
  console.log('');

  res.json(paymentIntent);
});

// POST /api/payment/confirm — Confirm a mock payment
router.post('/confirm', (req, res) => {
  const { paymentIntentId } = req.body;

  if (!paymentIntentId) {
    return res.status(400).json({ error: 'paymentIntentId is required' });
  }

  // Simulate successful payment
  const result = {
    id: paymentIntentId,
    status: 'succeeded',
    confirmedAt: new Date().toISOString(),
  };

  console.log(`  ✅ Payment ${paymentIntentId} confirmed!`);

  res.json(result);
});

module.exports = router;
