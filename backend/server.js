const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const attractionsRoutes = require('./routes/attractions');
const hostelsRoutes = require('./routes/hostels');
const bookingsRoutes = require('./routes/bookings');
const adminRoutes = require('./routes/admin');
const feedbackRoutes = require('./routes/feedback');
const db = require('./config/database');
const ownerRoutes = require('./routes/owner');
const attractionRoutes = require('./api-routes-example');
const app = express();
const hostelImagesRoutes = require('./routes/hostel-images');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/owner', ownerRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/attractions', attractionsRoutes);
app.use('/api/hostels', hostelsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use(attractionRoutes);
app.use('/api/owners', ownerRoutes);
app.use('/api/hostel-images', hostelImagesRoutes);

app.get('/api/attractions', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    // 1. ดึงข้อมูล attractions ทั้งหมด
    const [attractions] = await connection.query(`
      SELECT * FROM attractions ORDER BY id
    `);
    
    // 2. ดึงรูปภาพของแต่ละ attraction
    for (let attraction of attractions) {
      const [images] = await connection.query(`
        SELECT id, image_url, display_order 
        FROM attraction_images 
        WHERE attraction_id = ? 
        ORDER BY display_order ASC
      `, [attraction.id]);
      
      // เพิ่ม images array เข้าไปใน attraction object
      attraction.images = images;
      
      // 3. ดึง events ถ้ามี
      const [events] = await connection.query(`
        SELECT * FROM events WHERE attraction_id = ?
      `, [attraction.id]);
      
      attraction.events = events;
    }
    
    connection.release();
    
    // ส่งข้อมูลกลับไป
    res.json(attractions);
    
    console.log('✅ ส่งข้อมูล attractions พร้อมรูป', attractions.length, 'รายการ');
    
  } catch (error) {
    console.error('❌ Error fetching attractions:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

app.get('/api/hostels', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    
    // 1. ดึงข้อมูล hostels ทั้งหมด
    const [hostels] = await connection.query(`
      SELECT * FROM hostels ORDER BY id
    `);
    
    // 2. ดึงรูปภาพของแต่ละ hostel
    for (let hostel of hostels) {
      const [images] = await connection.query(`
        SELECT id, image_url, display_order 
        FROM hostel_images 
        WHERE hostel_id = ? 
        ORDER BY display_order ASC
      `, [hostel.id]);
      
      // เพิ่ม images array เข้าไปใน hostel object
      hostel.images = images;
    }
    
    connection.release();
    
    // ส่งข้อมูลกลับไป
    res.json(hostels);
    
    console.log('✅ ส่งข้อมูล hostels พร้อมรูป', hostels.length, 'รายการ');
    
  } catch (error) {
    console.error('❌ Error fetching hostels:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Test Database Connection Route
app.get('/test-db', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT 1 + 1 AS result');
    res.json({ 
      success: true, 
      message: 'Database connection successful!',
      result: rows[0].result 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Database connection failed',
      error: error.message 
    });
  }
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});