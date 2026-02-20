const express = require('express');
const router = express.Router();
const db = require('../config/database');

// ดึงข้อมูลที่พักทั้งหมด
router.get('/', async (req, res) => {
  try {
    const [hostels] = await db.query(`
      SELECT 
        *,
        COALESCE(average_rating, 0) as average_rating,
        COALESCE(total_reviews, 0) as total_reviews
      FROM hostels 
      ORDER BY average_rating DESC, price ASC
    `);
    res.json(hostels);
  } catch (error) {
    console.error('Error fetching hostels:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดึงข้อมูลที่พักตาม ID
router.get('/:id', async (req, res) => {
  try {
    const [hostels] = await db.query(`
      SELECT 
        *,
        COALESCE(average_rating, 0) as average_rating,
        COALESCE(total_reviews, 0) as total_reviews
      FROM hostels 
      WHERE id = ?
    `, [req.params.id]);
    
    if (hostels.length === 0) {
      return res.status(404).json({ message: 'ไม่พบที่พัก' });
    }
    
    res.json(hostels[0]);
  } catch (error) {
    console.error('Error fetching hostel:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;