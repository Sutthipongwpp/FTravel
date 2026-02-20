const express = require('express');
const router = express.Router();
const db = require('../config/database');
const adminAuth = require('../middleware/adminAuth');
const bcrypt = require('bcrypt');

// ========== DASHBOARD ==========

// สถิติภาพรวม
router.get('/dashboard/stats', adminAuth, async (req, res) => {
  try {
    const [totalUsers] = await db.query('SELECT COUNT(*) as count FROM users WHERE role = "user"');
    const [totalBookings] = await db.query('SELECT COUNT(*) as count FROM bookings');
    const [totalRevenue] = await db.query('SELECT SUM(total_price) as revenue FROM bookings WHERE status = "confirmed"');
    const [pendingFeedback] = await db.query('SELECT COUNT(*) as count FROM feedback WHERE status = "pending"');
    
    const [recentBookings] = await db.query(`
      SELECT b.*, u.name as user_name, h.name as hostel_name
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN hostels h ON b.hostel_id = h.id
      ORDER BY b.created_at DESC
      LIMIT 10
    `);

    res.json({
      stats: {
        totalUsers: totalUsers[0].count,
        totalBookings: totalBookings[0].count,
        totalRevenue: totalRevenue[0].revenue || 0,
        pendingFeedback: pendingFeedback[0].count
      },
      recentBookings
    });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ========== USERS MANAGEMENT ==========

// ดูผู้ใช้ทั้งหมด
router.get('/users', adminAuth, async (req, res) => {
  try {
    const [users] = await db.query(`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
      COUNT(b.id) as total_bookings,
      SUM(CASE WHEN b.status = 'confirmed' THEN b.total_price ELSE 0 END) as total_spent
      FROM users u
      LEFT JOIN bookings b ON u.id = b.user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ดูข้อมูลผู้ใช้ตาม ID
router.get('/users/:id', adminAuth, async (req, res) => {
  try {
    const [users] = await db.query('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?', [req.params.id]);
    if (users.length === 0) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
    }

    const [bookings] = await db.query(`
      SELECT b.*, h.name as hostel_name
      FROM bookings b
      JOIN hostels h ON b.hostel_id = h.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC
    `, [req.params.id]);

    res.json({ user: users[0], bookings });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ลบผู้ใช้
router.delete('/users/:id', adminAuth, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM users WHERE id = ? AND role = "user"', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้หรือไม่สามารถลบได้' });
    }
    res.json({ message: 'ลบผู้ใช้สำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ========== BOOKINGS MANAGEMENT ==========

// ดูการจองทั้งหมด
router.get('/bookings', adminAuth, async (req, res) => {
  try {
    const [bookings] = await db.query(`
      SELECT b.*, 
        u.name as user_name, 
        u.email as user_email,
        h.name as hostel_name, 
        h.location
      FROM bookings b
      JOIN users u ON b.user_id = u.id
      JOIN hostels h ON b.hostel_id = h.id
      ORDER BY b.created_at DESC
    `);
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// อัพเดทสถานะการจอง
router.patch('/bookings/:id/status', adminAuth, async (req, res) => {
  try {
    const { status, admin_note } = req.body;
    
    const [result] = await db.query(
      'UPDATE bookings SET status = ?, admin_note = ? WHERE id = ?',
      [status, admin_note || null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบการจอง' });
    }

    res.json({ message: 'อัพเดทสถานะสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ลบการจอง
router.delete('/bookings/:id', adminAuth, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM bookings WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบการจอง' });
    }
    res.json({ message: 'ลบการจองสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ========== FEEDBACK MANAGEMENT ==========

// ดู feedback ทั้งหมด
router.get('/feedback', adminAuth, async (req, res) => {
  try {
    const [feedback] = await db.query(`
      SELECT f.*, 
        u.name as user_name,
        u.email as user_email,
        b.id as booking_id,
        h.name as hostel_name
      FROM feedback f
      JOIN users u ON f.user_id = u.id
      LEFT JOIN bookings b ON f.booking_id = b.id
      LEFT JOIN hostels h ON b.hostel_id = h.id
      ORDER BY f.created_at DESC
    `);
    res.json(feedback);
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// อัพเดทสถานะ feedback
router.patch('/feedback/:id/status', adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    
    const [result] = await db.query(
      'UPDATE feedback SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบ feedback' });
    }

    res.json({ message: 'อัพเดทสถานะสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// ลบ feedback
router.delete('/feedback/:id', adminAuth, async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM feedback WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบ feedback' });
    }
    res.json({ message: 'ลบ feedback สำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});


// ========== USER PASSWORD MANAGEMENT ==========

// รีเซ็ต Password ของ User
router.patch('/users/:id/reset-password', adminAuth, async (req, res) => {
  try {
    const { new_password } = req.body;
    const userId = req.params.id;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ message: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' });
    }

    // ตรวจสอบว่า user มีอยู่จริง และไม่ใช่ admin
    const [users] = await db.query('SELECT id, role FROM users WHERE id = ?', [userId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้' });
    }

    if (users[0].role === 'admin') {
      return res.status(403).json({ message: 'ไม่สามารถแก้ไขรหัสผ่านของ Admin ได้' });
    }

    // Hash password ใหม่
    const hashedPassword = await bcrypt.hash(new_password, 10);

    // อัพเดท password
    const [result] = await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่สามารถอัพเดทรหัสผ่านได้' });
    }

    res.json({ 
      message: 'รีเซ็ตรหัสผ่านสำเร็จ',
      new_password: new_password  // ส่งกลับไปแสดงให้ admin เห็น
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

// อัพเดทข้อมูล User (ไม่รวม password)
router.patch('/users/:id', adminAuth, async (req, res) => {
  try {
    const { name, email, phone } = req.body;
    const userId = req.params.id;

    // ตรวจสอบว่า email ซ้ำกับคนอื่นหรือไม่
    if (email) {
      const [existing] = await db.query(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, userId]
      );

      if (existing.length > 0) {
        return res.status(400).json({ message: 'อีเมลนี้ถูกใช้งานแล้ว' });
      }
    }

    const [result] = await db.query(
      'UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ? AND role = "user"',
      [name, email, phone, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'ไม่พบผู้ใช้หรือไม่สามารถแก้ไขได้' });
    }

    res.json({ message: 'อัพเดทข้อมูลสำเร็จ' });
  } catch (error) {
    res.status(500).json({ message: 'เกิดข้อผิดพลาด', error: error.message });
  }
});

module.exports = router;