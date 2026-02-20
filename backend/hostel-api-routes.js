// hostel-api-routes.js
// API endpoints สำหรับดึงข้อมูล hostels และรูปภาพ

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

// GET: ดึงข้อมูลที่พักทั้งหมด
router.get('/api/hostels', async (req, res) => {
  try {
    const [hostels] = await pool.query(`
      SELECT 
        id, 
        name, 
        location, 
        price,
        rating, 
        image_url, 
        latitude, 
        longitude, 
        address,
        phone,
        check_in_time,
        check_out_time,
        facilities,
        description,
        created_at
      FROM hostels
      ORDER BY rating DESC, price ASC
    `);

    res.json(hostels);
  } catch (error) {
    console.error('Error fetching hostels:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
  }
});

// GET: ดึงข้อมูลที่พักตาม ID
router.get('/api/hostels/:id', async (req, res) => {
  try {
    const [hostels] = await pool.query(
      'SELECT * FROM hostels WHERE id = ?',
      [req.params.id]
    );

    if (hostels.length === 0) {
      return res.status(404).json({ error: 'ไม่พบที่พัก' });
    }

    res.json(hostels[0]);
  } catch (error) {
    console.error('Error fetching hostel:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
  }
});

// GET: ดึงรูปภาพทั้งหมดจากตาราง hostel_images
router.get('/api/hostel-images', async (req, res) => {
  try {
    const [images] = await pool.query(`
      SELECT 
        id,
        hostel_id,
        image_url,
        display_order
      FROM hostel_images
      ORDER BY hostel_id, display_order
    `);

    res.json(images);
  } catch (error) {
    console.error('Error fetching hostel images:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลรูปภาพ' });
  }
});

// GET: ดึงรูปภาพของที่พักเฉพาะ ID
router.get('/api/hostel-images/:hostelId', async (req, res) => {
  try {
    const [images] = await pool.query(
      `SELECT 
        id,
        hostel_id,
        image_url,
        display_order
      FROM hostel_images
      WHERE hostel_id = ?
      ORDER BY display_order`,
      [req.params.hostelId]
    );

    res.json(images);
  } catch (error) {
    console.error('Error fetching hostel images:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการดึงข้อมูลรูปภาพ' });
  }
});

// POST: เพิ่มรูปภาพใหม่สำหรับที่พัก
router.post('/api/hostel-images', async (req, res) => {
  try {
    const { hostel_id, image_url, display_order } = req.body;

    if (!hostel_id || !image_url) {
      return res.status(400).json({ 
        error: 'กรุณาระบุ hostel_id และ image_url' 
      });
    }

    const [result] = await pool.query(
      `INSERT INTO hostel_images (hostel_id, image_url, display_order)
       VALUES (?, ?, ?)`,
      [hostel_id, image_url, display_order || null]
    );

    res.status(201).json({
      message: 'เพิ่มรูปภาพสำเร็จ',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error adding hostel image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเพิ่มรูปภาพ' });
  }
});

// PUT: อัพเดทลำดับการแสดงรูปภาพ
router.put('/api/hostel-images/:id', async (req, res) => {
  try {
    const { display_order, image_url } = req.body;
    
    let query = 'UPDATE hostel_images SET ';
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
    console.error('Error updating hostel image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการอัพเดทรูปภาพ' });
  }
});

// DELETE: ลบรูปภาพ
router.delete('/api/hostel-images/:id', async (req, res) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM hostel_images WHERE id = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'ไม่พบรูปภาพ' });
    }

    res.json({ message: 'ลบรูปภาพสำเร็จ' });
  } catch (error) {
    console.error('Error deleting hostel image:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการลบรูปภาพ' });
  }
});

// GET: ค้นหาที่พักตามราคา
router.get('/api/hostels/search/price', async (req, res) => {
  try {
    const { min, max } = req.query;
    
    let query = 'SELECT * FROM hostels WHERE 1=1';
    let params = [];

    if (min) {
      query += ' AND price >= ?';
      params.push(min);
    }

    if (max) {
      query += ' AND price <= ?';
      params.push(max);
    }

    query += ' ORDER BY price ASC';

    const [hostels] = await pool.query(query, params);
    res.json(hostels);
  } catch (error) {
    console.error('Error searching hostels:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการค้นหา' });
  }
});

// GET: ค้นหาที่พักตามคะแนน
router.get('/api/hostels/search/rating', async (req, res) => {
  try {
    const { minRating } = req.query;
    
    const [hostels] = await pool.query(
      'SELECT * FROM hostels WHERE rating >= ? ORDER BY rating DESC',
      [minRating || 0]
    );

    res.json(hostels);
  } catch (error) {
    console.error('Error searching hostels:', error);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการค้นหา' });
  }
});

module.exports = router;