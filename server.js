const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

// Initialize Express app
const app = express();
app.use(cors());
app.use(express.json());

// MongoDB URI (update if you're using Atlas)
const mongoURI = 'mongodb://localhost:27017/sampledb';

// Connect to MongoDB
mongoose.connect(mongoURI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));


// -------------------
// Sneaker Schema
// -------------------
const sneakerSchema = new mongoose.Schema({
  name: String,
  model: String,
  price: Number,
  color: String,
  sizes: [Number],
  inStock: Boolean,
  img: String,
});

const Sneaker = mongoose.model('Sneaker', sneakerSchema);


// -------------------
// CartItem Schema
// -------------------
const cartItemSchema = new mongoose.Schema({
  sneaker: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Sneaker',
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
});

const CartItem = mongoose.model('CartItem', cartItemSchema);


// -------------------
// Sneaker Routes
// -------------------

// GET all sneakers
app.get('/api/sneakers', async (req, res) => {
  try {
    const sneakers = await Sneaker.find();
    res.json(sneakers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST new sneaker
app.post('/api/sneakers', async (req, res) => {
  const { name, model, price, color, sizes, inStock, img } = req.body;

  const newSneaker = new Sneaker({
    name,
    model,
    price,
    color,
    sizes,
    inStock,
    img,
  });

  try {
    const saved = await newSneaker.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});


// -------------------
// Cart Routes
// -------------------

// GET all cart items (with sneaker details)
app.get('/api/cart', async (req, res) => {
  try {
    const cartItems = await CartItem.find().populate('sneaker');
    res.json(cartItems);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST add to cart
app.post('/api/cart', async (req, res) => {
  const { sneakerId, quantity } = req.body;

  console.log('📥 Add to Cart:', req.body);

  if (!mongoose.Types.ObjectId.isValid(sneakerId)) {
    return res.status(400).json({ message: 'Invalid sneaker ID format' });
  }

  try {
    const sneaker = await Sneaker.findById(sneakerId);
    if (!sneaker) {
      return res.status(404).json({ message: 'Sneaker not found' });
    }

    // Check if already in cart
    const existingItem = await CartItem.findOne({ sneaker: sneakerId });

    if (existingItem) {
      existingItem.quantity += quantity;
      await existingItem.save();
      console.log('🔁 Updated cart item');
      return res.status(200).json(existingItem);
    }

    // New cart item
    const cartItem = new CartItem({
      sneaker: sneakerId,
      quantity,
    });

    const savedItem = await cartItem.save();
    console.log('✅ New item added to cart');
    res.status(201).json(savedItem);

  } catch (err) {
    console.error('❌ Error adding to cart:', err);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// DELETE item from cart
app.delete('/api/cart/:id', async (req, res) => {
  try {
    const deleted = await CartItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Cart item not found' });
    }
    res.json({ message: 'Item removed from cart' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// -------------------
// Start Server
// -------------------
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
