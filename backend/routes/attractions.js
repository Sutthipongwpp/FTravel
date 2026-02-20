const express = require('express');
const router = express.Router();
const db = require('../config/database');

// ดึงข้อมูลสถานที่ท่องเที่ยวทั้งหมด
router.get('/', async (req, res) => {
  try {
    const [attractions] = await db.query('SELECT * FROM attractions ORDER BY rating DESC');
    
    // แปลง events จาก JSON string เป็น object
    const attractionsWithEvents = attractions.map(attraction => ({
      ...attraction,
      events: attraction.events ? JSON.parse(attraction.events) : []
    }));
    
    res.json(attractionsWithEvents);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดึงข้อมูลสถานที่ท่องเที่ยวตาม ID
router.get('/:id', async (req, res) => {
  try {
    const [attractions] = await db.query('SELECT * FROM attractions WHERE id = ?', [req.params.id]);
    
    if (attractions.length === 0) {
      return res.status(404).json({ message: 'ไม่พบสถานที่ท่องเที่ยว' });
    }
    
    const attraction = {
      ...attractions[0],
      events: attractions[0].events ? JSON.parse(attractions[0].events) : []
    };
    
    res.json(attraction);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;