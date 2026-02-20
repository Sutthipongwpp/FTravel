const express = require('express');
const router = express.Router();
const db = require('../config/database');
const auth = require('../middleware/auth');

// สร้างการจอง (ต้อง login)
router.post('/', auth, async (req, res) => {
  try {
    const { hostel_id, check_in, check_out, guests, total_price } = req.body;
    const user_id = req.user.id;

    const [result] = await db.query(
      'INSERT INTO bookings (user_id, hostel_id, check_in, check_out, guests, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [user_id, hostel_id, check_in, check_out, guests, total_price, 'pending']  // ← เปลี่ยนจาก 'confirmed' เป็น 'pending'
    );

    res.status(201).json({ 
      message: 'จองสำเร็จ กรุณารอการยืนยันจากผู้ดูแล',  // ← เปลี่ยนข้อความ
      booking_id: result.insertId 
    });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดูประวัติการจอง
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const [bookings] = await db.query(`
      SELECT 
        b.*,
        h.name as hostel_name,
        h.location,
        h.price
      FROM bookings b
      JOIN hostels h ON b.hostel_id = h.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `, [req.user.id]);

    res.json(bookings);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ยกเลิกการจอง (เฉพาะสถานะ pending เท่านั้น)
router.patch('/:id/cancel', auth, async (req, res) => {
  try {
    // ตรวจสอบว่าการจองเป็นของ user และยังเป็น pending อยู่
    const [booking] = await db.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (booking.length === 0) {
      return res.status(404).json({ message: 'ไม่พบการจอง' });
    }

    if (booking[0].status === 'cancelled') {
      return res.status(400).json({ message: 'การจองนี้ถูกยกเลิกแล้ว' });
    }

    if (booking[0].status === 'confirmed') {
      return res.status(400).json({ message: 'ไม่สามารถยกเลิกการจองที่ได้รับการยืนยันแล้ว กรุณาติดต่อผู้ดูแล' });
    }

    const [result] = await db.query(
      'UPDATE bookings SET status = ? WHERE id = ? AND user_id = ?',
      ['cancelled', req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบการจอง' });
    }

    res.json({ message: 'ยกเลิกการจองสำเร็จ' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;