// api-routes-example.js
// ตัวอย่าง API endpoints สำหรับดึงข้อมูล attractions และรูปภาพ

const express = require('express');
const router = express.Router();
const mysql = require('mysql2/promise');

// สร้าง connection pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'travel_booking',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// GET: ดึงข้อมูลสถานที่ท่องเที่ยวทั้งหมด
router.get('/api/attractions', async (req, res) => {
  try {
    const [attractions] = await pool.query(`
      SELECT 
        id, 
        name, 
        location, 
        description, 
        image_url, 
        latitude, 
        longitude, 
        events, 
        opening_hours, 
        entrance_fee, 
        rating,
        created_at
      FROM attractions
      ORDER BY rating DESC
    `);

    // แปลง events จาก JSON string เป็น object
    attractions.forEach(attraction => {
      if (attraction.events) {
        try {
          attraction.events = JSON.parse(attraction.events);
        } catch (e) {
          attraction.events = [];
        }
      } else {
        attraction.events = [];
      }
    });

    res.json(attractions);
  } catch (error) {
    console.error('Error fetching attractions:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
  }
});

// GET: ดึงข้อมูลสถานที่ท่องเที่ยวตาม ID
router.get('/api/attractions/:id', async (req, res) => {
  try {
    const [attractions] = await pool.query(
      'SELECT * FROM attractions WHERE id = ?',
      [req.params.id]
    );

    if (attractions.length === 0) {
      return res.status(404).json({ error: 'ไม่พบสถานที่ท่องเที่ยว' });
    }

    const attraction = attractions[0];

    // แปลง events จาก JSON string
    if (attraction.events) {
      try {
        attraction.events = JSON.parse(attraction.events);
      } catch (e) {
        attraction.events = [];
      }
    }

    res.json(attraction);
  } catch (error) {
    console.error('Error fetching attraction:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
  }
});

// GET: ดึงรูปภาพทั้งหมดจากตาราง attraction_images
router.get('/api/attraction-images', async (req, res) => {
  try {
    const [images] = await pool.query(`
      SELECT 
        id,
        attraction_id,
        image_url,
        display_order
      FROM attraction_images
      ORDER BY attraction_id, display_order
    `);

    res.json(images);
  } catch (error) {
    console.error('Error fetching attraction images:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลรูปภาพ' });
  }
});

// GET: ดึงรูปภาพของสถานที่ท่องเที่ยวเฉพาะ ID
router.get('/api/attraction-images/:attractionId', async (req, res) => {
  try {
    const [images] = await pool.query(
      `SELECT 
        id,
        attraction_id,
        image_url,
        display_order
      FROM attraction_images
      WHERE attraction_id = ?
      ORDER BY display_order`,
      [req.params.attractionId]
    );

    res.json(images);
  } catch (error) {
    console.error('Error fetching attraction images:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลรูปภาพ' });
  }
});

// POST: เพิ่มรูปภาพใหม่สำหรับสถานที่ท่องเที่ยว
router.post('/api/attraction-images', async (req, res) => {
  try {
    const { attraction_id, image_url, display_order } = req.body;

    if (!attraction_id || !image_url) {
      return res.status(400).json({ 
        error: 'กรุณาระบุ attraction_id และ image_url' 
      });
    }

    const [result] = await pool.query(
      `INSERT INTO attraction_images (attraction_id, image_url, display_order)
       VALUES (?, ?, ?)`,
      [attraction_id, image_url, display_order || null]
    );

    res.status(201).json({
      message: 'เพิ่มรูปภาพสำเร็จ',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error adding attraction image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเพิ่มรูปภาพ' });
  }
});

// PUT: อัพเดทลำดับการแสดงรูปภาพ
router.put('/api/attraction-images/:id', async (req, res) => {
  try {
    const { display_order, image_url } = req.body;
    
    let query = 'UPDATE attraction_images SET ';
    let params = [];
    let updates = [];

    if (display_order !== undefined) {
      updates.push('display_order = ?');
      params.push(display_order);
    }
    
    if (image_url) {
      updates.push('image_url = ?');
      params.push(image_url);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'ไม่มีข้อมูลที่จะอัพเดท' });
    }

    query += updates.join(', ') + ' WHERE id = ?';
    params.push(req.params.id);

    const [result] = await pool.query(query, params);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'ไม่พบรูปภาพ' });
    }

    res.json({ message: 'อัพเดทรูปภาพสำเร็จ' });
  } catch (error) {
    console.error('Error updating attraction image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการอัพเดทรูปภาพ' });
  }
});

// DELETE: ลบรูปภาพ
router.delete('/api/attraction-images/:id', async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM attraction_images WHERE id = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'ไม่พบรูปภาพ' });
    }

    res.json({ message: 'ลบรูปภาพสำเร็จ' });
  } catch (error) {
    console.error('Error deleting attraction image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการลบรูปภาพ' });
  }
});

module.exports = router;