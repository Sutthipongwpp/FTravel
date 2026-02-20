const express = require('express');
const router = express.Router();
const db = require('../config/database');

// ดึงรูปภาพทั้งหมด
router.get('/', async (req, res) => {
  try {
    const [images] = await db.query(`
      SELECT * FROM hostel_images 
      ORDER BY hostel_id, display_order
    `);
    res.json(images);
  } catch (error) {
    console.error('Error fetching hostel images:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดึงรูปภาพของที่พักแต่ละแห่ง
router.get('/hostel/:hostelId', async (req, res) => {
  try {
    const [images] = await db.query(`
      SELECT * FROM hostel_images 
      WHERE hostel_id = ?
      ORDER BY display_order
    `, [req.params.hostelId]);
    res.json(images);
  } catch (error) {
    console.error('Error fetching images:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;