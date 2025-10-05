// server.js - Main Backend Server
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIO = require('socket.io');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/discom_queue';
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB Connected'))
  .catch(err => console.log('MongoDB Error:', err));

// ============== SCHEMAS ==============

// Token Schema
const tokenSchema = new mongoose.Schema({
  tokenId: { type: String, required: true, unique: true },
  customerId: String,
  customerName: String,
  customerPhone: String,
  serviceType: { 
    type: String, 
    enum: ['New Connection', 'Bill Payment', 'Technical Issues', 'Documentation'],
    required: true 
  },
  status: { 
    type: String, 
    enum: ['waiting', 'serving', 'completed', 'cancelled'],
    default: 'waiting'
  },
  counterId: { type: Number, required: true },
  priority: { type: Number, default: 0 },
  estimatedWaitTime: Number,
  createdAt: { type: Date, default: Date.now },
  calledAt: Date,
  completedAt: Date,
  rating: Number,
  feedback: String
});

// Counter Schema
const counterSchema = new mongoose.Schema({
  counterId: { type: Number, required: true, unique: true },
  counterName: String,
  serviceType: String,
  staffId: String,
  staffName: String,
  status: { 
    type: String, 
    enum: ['active', 'break', 'offline'],
    default: 'offline'
  },
  currentToken: String,
  tokensServedToday: { type: Number, default: 0 },
  avgServiceTime: { type: Number, default: 0 }
});

// Staff Schema
const staffSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['staff', 'admin'], default: 'staff' },
  assignedCounter: Number,
  createdAt: { type: Date, default: Date.now }
});

// Statistics Schema
const statisticsSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  totalTokens: { type: Number, default: 0 },
  tokensServed: { type: Number, default: 0 },
  tokensCancelled: { type: Number, default: 0 },
  avgWaitTime: { type: Number, default: 0 },
  avgServiceTime: { type: Number, default: 0 },
  customerSatisfaction: { type: Number, default: 0 },
  peakHours: [String]
});

const Token = mongoose.model('Token', tokenSchema);
const Counter = mongoose.model('Counter', counterSchema);
const Staff = mongoose.model('Staff', staffSchema);
const Statistics = mongoose.model('Statistics', statisticsSchema);

// ============== MIDDLEWARE ==============

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ============== UTILITY FUNCTIONS ==============

// Generate Token ID
function generateTokenId(serviceType) {
  const prefix = {
    'New Connection': 'A',
    'Bill Payment': 'B',
    'Technical Issues': 'C',
    'Documentation': 'D'
  };
  
  const randomNum = Math.floor(Math.random() * 900) + 100;
  return `${prefix[serviceType]}${randomNum}`;
}

// Calculate Estimated Wait Time
async function calculateWaitTime(counterId, serviceType) {
  const queueCount = await Token.countDocuments({ 
    counterId, 
    status: 'waiting' 
  });
  
  const counter = await Counter.findOne({ counterId });
  const avgTime = counter?.avgServiceTime || 10;
  
  return queueCount * avgTime;
}

// ============== ROUTES ==============

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'DISCOM Queue Management System API' });
});

// ========== AUTHENTICATION ROUTES ==========

// Staff Registration
app.post('/api/auth/register', async (req, res) => {
  try {
    const { employeeId, name, email, password, role } = req.body;

    // Check if staff exists
    const existingStaff = await Staff.findOne({ 
      $or: [{ employeeId }, { email }] 
    });
    
    if (existingStaff) {
      return res.status(400).json({ error: 'Staff member already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create staff
    const staff = new Staff({
      employeeId,
      name,
      email,
      password: hashedPassword,
      role: role || 'staff'
    });

    await staff.save();

    res.status(201).json({ 
      message: 'Staff registered successfully',
      staffId: staff._id 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Staff Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { employeeId, password } = req.body;

    // Find staff
    const staff = await Staff.findOne({ employeeId });
    if (!staff) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, staff.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT
    const token = jwt.sign(
      { 
        staffId: staff._id, 
        employeeId: staff.employeeId, 
        role: staff.role 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '8h' }
    );

    res.json({
      token,
      staff: {
        id: staff._id,
        employeeId: staff.employeeId,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        assignedCounter: staff.assignedCounter
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== TOKEN ROUTES ==========

// Generate New Token
app.post('/api/tokens/generate', async (req, res) => {
  try {
    const { 
      customerName, 
      customerPhone, 
      serviceType, 
      priority 
    } = req.body;

    // Find available counter for service
    const counter = await Counter.findOne({ 
      serviceType, 
      status: { $in: ['active', 'break'] }
    });

    if (!counter) {
      return res.status(400).json({ 
        error: 'No counters available for this service' 
      });
    }

    // Generate token
    const tokenId = generateTokenId(serviceType);
    const estimatedWaitTime = await calculateWaitTime(counter.counterId, serviceType);

    const token = new Token({
      tokenId,
      customerName,
      customerPhone,
      serviceType,
      counterId: counter.counterId,
      priority: priority || 0,
      estimatedWaitTime
    });

    await token.save();

    // Emit socket event
    io.emit('tokenGenerated', token);

    res.status(201).json({
      message: 'Token generated successfully',
      token: {
        tokenId: token.tokenId,
        serviceType: token.serviceType,
        counterId: token.counterId,
        estimatedWaitTime: token.estimatedWaitTime,
        position: await Token.countDocuments({ 
          counterId: token.counterId, 
          status: 'waiting',
          createdAt: { $lt: token.createdAt }
        }) + 1
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Token Status
app.get('/api/tokens/:tokenId', async (req, res) => {
  try {
    const token = await Token.findOne({ tokenId: req.params.tokenId });
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    const position = await Token.countDocuments({ 
      counterId: token.counterId, 
      status: 'waiting',
      createdAt: { $lt: token.createdAt }
    });

    res.json({
      ...token.toObject(),
      position: position + 1
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get All Tokens (with filters)
app.get('/api/tokens', async (req, res) => {
  try {
    const { status, counterId, serviceType, date } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (counterId) query.counterId = parseInt(counterId);
    if (serviceType) query.serviceType = serviceType;
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + 1);
      query.createdAt = { $gte: startDate, $lt: endDate };
    }

    const tokens = await Token.find(query).sort({ createdAt: -1 });
    res.json(tokens);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Call Next Token
app.post('/api/tokens/call-next', authenticateToken, async (req, res) => {
  try {
    const { counterId } = req.body;

    // Find next token in queue
    const nextToken = await Token.findOne({ 
      counterId, 
      status: 'waiting' 
    }).sort({ priority: -1, createdAt: 1 });

    if (!nextToken) {
      return res.status(404).json({ error: 'No tokens in queue' });
    }

    // Update token status
    nextToken.status = 'serving';
    nextToken.calledAt = new Date();
    await nextToken.save();

    // Update counter
    await Counter.updateOne(
      { counterId },
      { currentToken: nextToken.tokenId }
    );

    // Emit socket event
    io.emit('tokenCalled', nextToken);

    res.json({
      message: 'Token called successfully',
      token: nextToken
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Complete Token Service
app.post('/api/tokens/complete', authenticateToken, async (req, res) => {
  try {
    const { tokenId, rating, feedback } = req.body;

    const token = await Token.findOne({ tokenId });
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    token.status = 'completed';
    token.completedAt = new Date();
    token.rating = rating;
    token.feedback = feedback;
    await token.save();

    // Update counter statistics
    const counter = await Counter.findOne({ counterId: token.counterId });
    if (counter) {
      counter.tokensServedToday += 1;
      counter.currentToken = null;
      
      // Calculate avg service time
      const serviceTime = (token.completedAt - token.calledAt) / 60000; // in minutes
      counter.avgServiceTime = 
        (counter.avgServiceTime * (counter.tokensServedToday - 1) + serviceTime) / 
        counter.tokensServedToday;
      
      await counter.save();
    }

    // Emit socket event
    io.emit('tokenCompleted', token);

    res.json({
      message: 'Service completed successfully',
      token
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel Token
app.post('/api/tokens/cancel/:tokenId', async (req, res) => {
  try {
    const token = await Token.findOne({ tokenId: req.params.tokenId });
    
    if (!token) {
      return res.status(404).json({ error: 'Token not found' });
    }

    token.status = 'cancelled';
    await token.save();

    io.emit('tokenCancelled', token);

    res.json({ message: 'Token cancelled successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== COUNTER ROUTES ==========

// Get All Counters
app.get('/api/counters', async (req, res) => {
  try {
    const counters = await Counter.find();
    res.json(counters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Counter by ID
app.get('/api/counters/:counterId', async (req, res) => {
  try {
    const counter = await Counter.findOne({ counterId: req.params.counterId });
    
    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    const queueCount = await Token.countDocuments({ 
      counterId: counter.counterId, 
      status: 'waiting' 
    });

    res.json({
      ...counter.toObject(),
      queueCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create Counter
app.post('/api/counters', authenticateToken, async (req, res) => {
  try {
    const { counterId, counterName, serviceType, staffName } = req.body;

    const counter = new Counter({
      counterId,
      counterName,
      serviceType,
      staffName,
      status: 'offline'
    });

    await counter.save();

    res.status(201).json({
      message: 'Counter created successfully',
      counter
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Counter Status
app.put('/api/counters/:counterId/status', authenticateToken, async (req, res) => {
  try {
    const { status, staffId, staffName } = req.body;

    const counter = await Counter.findOneAndUpdate(
      { counterId: req.params.counterId },
      { 
        status, 
        staffId, 
        staffName,
        ...(status === 'offline' && { currentToken: null })
      },
      { new: true }
    );

    if (!counter) {
      return res.status(404).json({ error: 'Counter not found' });
    }

    io.emit('counterUpdated', counter);

    res.json({
      message: 'Counter status updated',
      counter
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== STATISTICS ROUTES ==========

// Get Dashboard Statistics
app.get('/api/statistics/dashboard', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalTokensToday,
      tokensServed,
      tokensWaiting,
      activeCounters,
      avgRating
    ] = await Promise.all([
      Token.countDocuments({ createdAt: { $gte: today } }),
      Token.countDocuments({ status: 'completed', completedAt: { $gte: today } }),
      Token.countDocuments({ status: 'waiting' }),
      Counter.countDocuments({ status: 'active' }),
      Token.aggregate([
        { $match: { rating: { $exists: true, $ne: null } } },
        { $group: { _id: null, avgRating: { $avg: '$rating' } } }
      ])
    ]);

    // Calculate average wait time
    const completedTokens = await Token.find({ 
      status: 'completed', 
      completedAt: { $gte: today } 
    });

    let totalWaitTime = 0;
    completedTokens.forEach(token => {
      if (token.calledAt && token.createdAt) {
        totalWaitTime += (token.calledAt - token.createdAt) / 60000; // in minutes
      }
    });

    const avgWaitTime = completedTokens.length > 0 
      ? totalWaitTime / completedTokens.length 
      : 0;

    res.json({
      totalTokensToday,
      tokensServed,
      tokensWaiting,
      activeCounters,
      avgWaitTime: Math.round(avgWaitTime * 10) / 10,
      customerSatisfaction: avgRating[0]?.avgRating 
        ? Math.round(avgRating[0].avgRating * 20) // Convert 5-star to percentage
        : 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Historical Statistics
app.get('/api/statistics/history', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    const query = {};
    if (startDate && endDate) {
      query.date = { 
        $gte: new Date(startDate), 
        $lte: new Date(endDate) 
      };
    }

    const statistics = await Statistics.find(query).sort({ date: -1 });
    res.json(statistics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ========== SOCKET.IO EVENTS ==========

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('joinCounter', (counterId) => {
    socket.join(`counter_${counterId}`);
    console.log(`Client joined counter ${counterId}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ========== INITIALIZATION ==========

// Initialize default counters
async function initializeCounters() {
  const counterCount = await Counter.countDocuments();
  
  if (counterCount === 0) {
    const defaultCounters = [
      { counterId: 1, counterName: 'Counter 1', serviceType: 'Bill Payment' },
      { counterId: 2, counterName: 'Counter 2', serviceType: 'New Connection' },
      { counterId: 3, counterName: 'Counter 3', serviceType: 'Technical Issues' },
      { counterId: 4, counterName: 'Counter 4', serviceType: 'Documentation' }
    ];

    await Counter.insertMany(defaultCounters);
    console.log('Default counters initialized');
  }
}

// ========== START SERVER ==========

const PORT = process.env.PORT || 5000;

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await initializeCounters();
});

module.exports = { app, server, io };