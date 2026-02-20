const express = require('express');
const router = express.Router();
const db = require('../config/database');
const auth = require('../middleware/auth');

// ฟังก์ชันอัพเดทคะแนนเฉลี่ยของที่พัก
async function updateHostelRating(hostelId) {
  try {
    const [ratings] = await db.query(`
      SELECT 
        AVG(f.rating) as avg_rating,
        COUNT(f.id) as review_count
      FROM feedback f
      INNER JOIN bookings b ON f.booking_id = b.id
      WHERE b.hostel_id = ? AND f.status IN ('reviewed', 'resolved')
    `, [hostelId]);

    const avgRating = ratings[0].avg_rating || 0;
    const reviewCount = ratings[0].review_count || 0;

    await db.query(`
      UPDATE hostels 
      SET average_rating = ?, total_reviews = ?
      WHERE id = ?
    `, [avgRating, reviewCount, hostelId]);

    console.log(`Updated rating for hostel ${hostelId}: ${avgRating} (${reviewCount} reviews)`);
    return { avgRating, reviewCount };
  } catch (error) {
    console.error('Error updating hostel rating:', error);
    throw error;
  }
}

// ส่ง feedback (ผู้ใช้ทั่วไป)
router.post('/', auth, async (req, res) => {
  try {
    const { booking_id, rating, comment } = req.body;

    // ตรวจสอบข้อมูล
    if (!booking_id || !rating) {
      return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'คะแนนต้องอยู่ระหว่าง 1-5' });
    }

    // ตรวจสอบว่า booking นี้เป็นของผู้ใช้หรือไม่
    const [bookings] = await db.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [booking_id, req.user.id]
    );

    if (bookings.length === 0) {
      return res.status(403).json({ message: 'ไม่สามารถให้ feedback การจองนี้ได้' });
    }

    const booking = bookings[0];

    // ตรวจสอบว่าการจองต้องเป็น confirmed
    if (booking.status !== 'confirmed') {
      return res.status(400).json({ message: 'สามารถให้ feedback ได้เฉพาะการจองที่ได้รับการยืนยันแล้วเท่านั้น' });
    }

    // ตรวจสอบว่าเคยให้ feedback แล้วหรือยัง
    const [existing] = await db.query(
      'SELECT * FROM feedback WHERE booking_id = ?',
      [booking_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: 'คุณให้ feedback การจองนี้ไปแล้ว' });
    }

    // เพิ่ม feedback (status เป็น reviewed ทันที)
    const [result] = await db.query(
      'INSERT INTO feedback (booking_id, user_id, rating, comment, status) VALUES (?, ?, ?, ?, ?)',
      [booking_id, req.user.id, rating, comment || '', 'reviewed']
    );

    // อัพเดทคะแนนที่พัก
    await updateHostelRating(booking.hostel_id);

    res.json({ 
      message: 'ส่ง feedback สำเร็จ',
      feedbackId: result.insertId
    });
  } catch (error) {
    console.error('Error creating feedback:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดึง feedback ของตัวเอง
router.get('/my-feedback', auth, async (req, res) => {
  try {
    const [feedback] = await db.query(`
      SELECT f.*, b.hostel_id,
        h.name as hostel_name
      FROM feedback f
      LEFT JOIN bookings b ON f.booking_id = b.id
      LEFT JOIN hostels h ON b.hostel_id = h.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    res.json(feedback);
  } catch (error) {
    console.error('Error fetching my feedback:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดึง feedback ของที่พักแต่ละแห่ง (สาธารณะ)
router.get('/hostel/:hostelId', async (req, res) => {
  try {
    const [feedback] = await db.query(`
      SELECT f.*, u.name as user_name,
        DATE_FORMAT(f.created_at, '%d/%m/%Y') as formatted_date
      FROM feedback f
      INNER JOIN bookings b ON f.booking_id = b.id
      INNER JOIN users u ON f.user_id = u.id
      WHERE b.hostel_id = ? AND f.status IN ('reviewed', 'resolved')
      ORDER BY f.created_at DESC
    `, [req.params.hostelId]);

    res.json(feedback);
  } catch (error) {
    console.error('Error fetching hostel feedback:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ===== เจ้าของที่พัก =====

// ดึง feedback ทั้งหมดของที่พักที่เป็นเจ้าของ
router.get('/owner/feedback', auth, async (req, res) => {
  try {
    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    const [feedback] = await db.query(`
      SELECT f.*, u.name as user_name, u.email as user_email,
        h.name as hostel_name, h.id as hostel_id, b.hostel_id
      FROM feedback f
      INNER JOIN bookings b ON f.booking_id = b.id
      INNER JOIN hostels h ON b.hostel_id = h.id
      INNER JOIN users u ON f.user_id = u.id
      WHERE h.owner_id = ?
      ORDER BY f.created_at DESC
    `, [req.user.id]);

    res.json(feedback);
  } catch (error) {
    console.error('Error fetching owner feedback:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// อัพเดทสถานะ feedback (เจ้าของที่พัก)
router.patch('/owner/feedback/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    const { status } = req.body;
    const feedbackId = req.params.id;

    // ตรวจสอบว่า feedback นี้เป็นของที่พักที่ตัวเองเป็นเจ้าของหรือไม่
    const [feedback] = await db.query(`
      SELECT f.*, b.hostel_id, h.owner_id
      FROM feedback f
      INNER JOIN bookings b ON f.booking_id = b.id
      INNER JOIN hostels h ON b.hostel_id = h.id
      WHERE f.id = ?
    `, [feedbackId]);

    if (feedback.length === 0) {
      return res.status(404).json({ message: 'ไม่พบ feedback' });
    }

    if (feedback[0].owner_id !== req.user.id) {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์แก้ไข feedback นี้' });
    }

    // อัพเดทสถานะ
    await db.query('UPDATE feedback SET status = ? WHERE id = ?', [status, feedbackId]);

    // อัพเดทคะแนนที่พัก
    await updateHostelRating(feedback[0].hostel_id);

    res.json({ message: 'อัพเดทสถานะสำเร็จ' });
  } catch (error) {
    console.error('Error updating feedback status:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ลบ feedback (เจ้าของที่พัก)
router.delete('/owner/feedback/:id', auth, async (req, res) => {
  try {
    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    const feedbackId = req.params.id;

    // ตรวจสอบว่า feedback นี้เป็นของที่พักที่ตัวเองเป็นเจ้าของหรือไม่
    const [feedback] = await db.query(`
      SELECT f.*, b.hostel_id, h.owner_id
      FROM feedback f
      INNER JOIN bookings b ON f.booking_id = b.id
      INNER JOIN hostels h ON b.hostel_id = h.id
      WHERE f.id = ?
    `, [feedbackId]);

    if (feedback.length === 0) {
      return res.status(404).json({ message: 'ไม่พบ feedback' });
    }

    if (feedback[0].owner_id !== req.user.id) {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์ลบ feedback นี้' });
    }

    const hostelId = feedback[0].hostel_id;

    // ลบ feedback
    await db.query('DELETE FROM feedback WHERE id = ?', [feedbackId]);

    // อัพเดทคะแนนที่พัก
    await updateHostelRating(hostelId);

    res.json({ message: 'ลบ feedback สำเร็จ' });
  } catch (error) {
    console.error('Error deleting feedback:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;