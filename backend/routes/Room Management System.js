// ========================================
// Backend API Endpoints for Room Management System
// ========================================
// ไฟล์นี้ควรเพิ่มเข้าไปในไฟล์ routes ของ backend

const express = require('express');
const router = express.Router();
const db = require('../config/database'); // ปรับตาม path ที่ใช้
const authenticateToken = require('../middleware/auth'); // ปรับตาม path ที่ใช้

// ========================================
// 1. API สำหรับตรวจสอบห้องว่าง
// ========================================

/**
 * GET /api/hostels/:id/availability
 * ตรวจสอบห้องว่างของที่พักในช่วงเวลาที่กำหนด
 */
router.get('/hostels/:id/availability', async (req, res) => {
  const { id } = req.params;
  const { check_in, check_out } = req.query;
  
  try {
    // ตรวจสอบว่ามีการส่งวันที่มาหรือไม่
    if (!check_in || !check_out) {
      return res.status(400).json({ message: 'กรุณาระบุวันที่เช็คอินและเช็คเอาท์' });
    }

    // ดึงข้อมูลที่พัก
    const [hostel] = await db.query('SELECT * FROM hostels WHERE id = ?', [id]);
    
    if (hostel.length === 0) {
      return res.status(404).json({ message: 'ไม่พบที่พัก' });
    }

    // หาจำนวนห้องที่ถูกจองในช่วงเวลานั้น
    const [bookings] = await db.query(
      `SELECT SUM(rooms_booked) as total_booked
       FROM bookings
       WHERE hostel_id = ? 
       AND status IN ('pending', 'confirmed')
       AND (
         (check_in <= ? AND check_out > ?) OR
         (check_in < ? AND check_out >= ?) OR
         (check_in >= ? AND check_out <= ?)
       )`,
      [id, check_in, check_in, check_out, check_out, check_in, check_out]
    );

    const totalBooked = bookings[0].total_booked || 0;
    const availableRooms = Math.max(0, (hostel[0].available_rooms || hostel[0].total_rooms) - totalBooked);

    res.json({ 
      available_rooms: availableRooms,
      total_rooms: hostel[0].total_rooms,
      booked_rooms: totalBooked
    });

  } catch (error) {
    console.error('Error checking availability:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการตรวจสอบห้องว่าง' });
  }
});

// ========================================
// 2. API สำหรับเจ้าของที่พัก (Owner)
// ========================================

/**
 * GET /api/owner/hostels
 * ดึงข้อมูลที่พักทั้งหมดของเจ้าของ
 */
router.get('/owner/hostels', authenticateToken, async (req, res) => {
  try {
    // ตรวจสอบว่าเป็น owner หรือไม่
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    const [hostels] = await db.query(
      'SELECT * FROM hostels WHERE owner_id = ? ORDER BY name',
      [req.user.id]
    );

    res.json(hostels);
  } catch (error) {
    console.error('Error fetching owner hostels:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

/**
 * PUT /api/owner/hostels/:id
 * อัพเดทข้อมูลที่พัก
 */
router.put('/owner/hostels/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { 
    total_rooms, 
    available_rooms, 
    adult_price, 
    child_price, 
    room_type, 
    max_guests_per_room 
  } = req.body;
  
  try {
    // ตรวจสอบสิทธิ์
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    // ตรวจสอบว่าเป็นเจ้าของที่พักหรือไม่
    const [hostel] = await db.query(
      'SELECT * FROM hostels WHERE id = ? AND owner_id = ?',
      [id, req.user.id]
    );

    if (hostel.length === 0 && req.user.role !== 'admin') {
      return res.status(404).json({ message: 'ไม่พบที่พักหรือไม่มีสิทธิ์แก้ไข' });
    }

    // Validation
    if (parseInt(available_rooms) > parseInt(total_rooms)) {
      return res.status(400).json({ message: 'จำนวนห้องว่างต้องไม่เกินจำนวนห้องทั้งหมด' });
    }

    // อัพเดทข้อมูล
    await db.query(
      `UPDATE hostels SET 
        total_rooms = ?, 
        available_rooms = ?, 
        adult_price = ?, 
        child_price = ?, 
        room_type = ?,
        max_guests_per_room = ?,
        price = ?
      WHERE id = ?`,
      [
        total_rooms, 
        available_rooms, 
        adult_price, 
        child_price, 
        room_type, 
        max_guests_per_room,
        adult_price, // อัพเดท price ให้เท่ากับ adult_price
        id
      ]
    );

    res.json({ message: 'อัพเดทข้อมูลสำเร็จ' });

  } catch (error) {
    console.error('Error updating hostel:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

/**
 * GET /api/owner/bookings
 * ดึงรายการจองทั้งหมดของที่พักที่เป็นเจ้าของ
 */
router.get('/owner/bookings', authenticateToken, async (req, res) => {
  try {
    // ตรวจสอบสิทธิ์
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    const [bookings] = await db.query(
      `SELECT 
        b.*, 
        h.name as hostel_name, 
        h.location,
        h.adult_price,
        h.child_price,
        u.name as user_name, 
        u.email as user_email, 
        u.phone as user_phone
       FROM bookings b
       JOIN hostels h ON b.hostel_id = h.id
       JOIN users u ON b.user_id = u.id
       WHERE h.owner_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json(bookings);

  } catch (error) {
    console.error('Error fetching owner bookings:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

/**
 * PATCH /api/owner/bookings/:id
 * อัพเดทสถานะการจอง
 */
router.patch('/owner/bookings/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { status, admin_note } = req.body;
  
  try {
    // ตรวจสอบสิทธิ์
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์เข้าถึง' });
    }

    // Validation สถานะ
    const validStatuses = ['pending', 'confirmed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'สถานะไม่ถูกต้อง' });
    }

    // ตรวจสอบว่าเป็นเจ้าของที่พักของการจองนี้หรือไม่
    const [booking] = await db.query(
      `SELECT b.*, h.owner_id 
       FROM bookings b 
       JOIN hostels h ON b.hostel_id = h.id 
       WHERE b.id = ?`,
      [id]
    );

    if (booking.length === 0) {
      return res.status(404).json({ message: 'ไม่พบการจอง' });
    }

    if (booking[0].owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'ไม่มีสิทธิ์แก้ไขการจองนี้' });
    }

    // อัพเดทสถานะ
    await db.query(
      'UPDATE bookings SET status = ?, admin_note = ? WHERE id = ?',
      [status, admin_note || null, id]
    );

    res.json({ message: 'อัพเดทสถานะสำเร็จ' });

  } catch (error) {
    console.error('Error updating booking status:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

// ========================================
// 3. API การจอง (อัพเดท)
// ========================================

/**
 * POST /api/bookings
 * สร้างการจองใหม่
 */
router.post('/bookings', authenticateToken, async (req, res) => {
  const { 
    hostel_id, 
    check_in, 
    check_out, 
    adults, 
    children, 
    rooms_booked, 
    guests, 
    total_price 
  } = req.body;
  
  try {
    // Validation
    if (!hostel_id || !check_in || !check_out || !adults || !rooms_booked) {
      return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
    }

    // ตรวจสอบวันที่
    const checkInDate = new Date(check_in);
    const checkOutDate = new Date(check_out);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInDate < today) {
      return res.status(400).json({ message: 'วันเช็คอินต้องไม่เป็นวันที่ผ่านมาแล้ว' });
    }

    if (checkOutDate <= checkInDate) {
      return res.status(400).json({ message: 'วันเช็คเอาท์ต้องมาหลังวันเช็คอิน' });
    }

    // ดึงข้อมูลที่พัก
    const [hostel] = await db.query('SELECT * FROM hostels WHERE id = ?', [hostel_id]);
    
    if (hostel.length === 0) {
      return res.status(404).json({ message: 'ไม่พบที่พัก' });
    }

    // ตรวจสอบห้องว่าง
    const [bookings] = await db.query(
      `SELECT SUM(rooms_booked) as total_booked
       FROM bookings
       WHERE hostel_id = ? 
       AND status IN ('pending', 'confirmed')
       AND (
         (check_in <= ? AND check_out > ?) OR
         (check_in < ? AND check_out >= ?) OR
         (check_in >= ? AND check_out <= ?)
       )`,
      [hostel_id, check_in, check_in, check_out, check_out, check_in, check_out]
    );

    const totalBooked = bookings[0].total_booked || 0;
    const availableRooms = (hostel[0].available_rooms || hostel[0].total_rooms) - totalBooked;

    if (availableRooms < rooms_booked) {
      return res.status(400).json({ 
        message: `ห้องไม่ว่างเพียงพอ มีห้องว่างเพียง ${availableRooms} ห้อง` 
      });
    }

    // ตรวจสอบจำนวนผู้เข้าพักต่อห้อง
    const maxGuests = (hostel[0].max_guests_per_room || 2) * rooms_booked;
    const totalGuests = parseInt(adults) + parseInt(children || 0);
    
    if (totalGuests > maxGuests) {
      return res.status(400).json({ 
        message: `จำนวนผู้เข้าพักเกินกำหนด สูงสุด ${maxGuests} คนสำหรับ ${rooms_booked} ห้อง` 
      });
    }

    // สร้างการจอง
    const [result] = await db.query(
      `INSERT INTO bookings 
       (user_id, hostel_id, check_in, check_out, adults, children, rooms_booked, guests, total_price, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        req.user.id, 
        hostel_id, 
        check_in, 
        check_out, 
        adults, 
        children || 0, 
        rooms_booked, 
        guests || totalGuests, 
        total_price
      ]
    );

    res.json({ 
      message: 'จองสำเร็จ รอผู้ดูแลยืนยันการจอง', 
      booking_id: result.insertId 
    });

  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาดในการจอง' });
  }
});

/**
 * GET /api/bookings/my-bookings
 * ดึงรายการจองของผู้ใช้ปัจจุบัน
 */
router.get('/bookings/my-bookings', authenticateToken, async (req, res) => {
  try {
    const [bookings] = await db.query(
      `SELECT 
        b.*, 
        h.name as hostel_name, 
        h.location,
        h.adult_price,
        h.child_price
       FROM bookings b
       JOIN hostels h ON b.hostel_id = h.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    res.json(bookings);

  } catch (error) {
    console.error('Error fetching my bookings:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

/**
 * PATCH /api/bookings/:id/cancel
 * ยกเลิกการจอง
 */
router.patch('/bookings/:id/cancel', authenticateToken, async (req, res) => {
  const { id } = req.params;
  
  try {
    // ตรวจสอบว่าเป็นการจองของผู้ใช้นี้หรือไม่
    const [booking] = await db.query(
      'SELECT * FROM bookings WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (booking.length === 0) {
      return res.status(404).json({ message: 'ไม่พบการจองหรือไม่มีสิทธิ์ยกเลิก' });
    }

    if (booking[0].status === 'cancelled') {
      return res.status(400).json({ message: 'การจองนี้ถูกยกเลิกแล้ว' });
    }

    if (booking[0].status === 'confirmed') {
      return res.status(400).json({ 
        message: 'ไม่สามารถยกเลิกการจองที่ได้รับการยืนยันแล้ว กรุณาติดต่อผู้ดูแล' 
      });
    }

    // ยกเลิกการจอง
    await db.query(
      'UPDATE bookings SET status = ?, admin_note = ? WHERE id = ?',
      ['cancelled', 'ยกเลิกโดยผู้ใช้', id]
    );

    res.json({ message: 'ยกเลิกการจองสำเร็จ' });

  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

// ========================================
// 4. API เพิ่มเติม
// ========================================

/**
 * GET /api/hostels/:id
 * ดึงข้อมูลที่พักแบบละเอียด
 */
router.get('/hostels/:id', async (req, res) => {
  const { id } = req.params;
  
  try {
    const [hostel] = await db.query('SELECT * FROM hostels WHERE id = ?', [id]);
    
    if (hostel.length === 0) {
      return res.status(404).json({ message: 'ไม่พบที่พัก' });
    }

    res.json(hostel[0]);

  } catch (error) {
    console.error('Error fetching hostel:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

/**
 * GET /api/hostels
 * ดึงรายการที่พักทั้งหมด
 */
router.get('/hostels', async (req, res) => {
  try {
    const [hostels] = await db.query('SELECT * FROM hostels ORDER BY rating DESC, name');
    res.json(hostels);
  } catch (error) {
    console.error('Error fetching hostels:', error);
    res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
  }
});

module.exports = router;