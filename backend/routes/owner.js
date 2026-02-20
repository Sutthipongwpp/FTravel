const express = require('express');
const router = express.Router();
const db = require('../config/database'); 
const oAuth = require('../middleware/oAuth'); // แก้ไขตรงนี้

// ==========================================
// 1. API ดึงข้อมูลการจอง (กรองตาม owner_id)
// ==========================================
router.get('/bookings', oAuth, async (req, res) => {
    try {
        const ownerId = req.user.id;
        
        // SQL ดึงเฉพาะการจองที่เป็นของที่พักของ Owner คนนี้
        const sql = `
            SELECT 
                b.*, 
                h.name as hostel_name,
                h.id as hostel_id,
                u.name as user_name,
                u.email as user_email,
                u.phone as user_phone
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            JOIN users u ON b.user_id = u.id
            WHERE h.owner_id = ?
            ORDER BY b.created_at DESC
        `;

        const [results] = await db.query(sql, [ownerId]);
        res.json(results);

    } catch (error) {
        console.error('Error fetching bookings:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูล' });
    }
});

// ==========================================
// 2. API อัพเดทสถานะการจอง (พร้อมจัดการสถานะห้อง)
// ==========================================
router.patch('/bookings/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { status, admin_note } = req.body;
        const ownerId = req.user.id;

        // ตรวจสอบว่าการจองนี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [booking] = await db.query(`
            SELECT b.*, b.assigned_room_id 
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            WHERE b.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (booking.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์แก้ไขการจองนี้' });
        }

        // เริ่ม Transaction
        await db.query('START TRANSACTION');

        try {
            // อัพเดทสถานะการจอง
            await db.query(
                'UPDATE bookings SET status = ?, admin_note = ? WHERE id = ?',
                [status, admin_note, id]
            );

            // ถ้ายกเลิกการจองและมีห้องที่ assign ไว้ ให้ปลดล็อคห้อง
            if (status === 'cancelled' && booking[0].assigned_room_id) {
                await db.query(
                    'UPDATE rooms SET is_available = 1 WHERE id = ?',
                    [booking[0].assigned_room_id]
                );
            }

            // Commit Transaction
            await db.query('COMMIT');

            res.json({ message: 'อัพเดทสถานะสำเร็จ' });
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 3. API ลบการจอง (พร้อมปลดล็อคห้อง)
// ==========================================
router.delete('/bookings/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        // ตรวจสอบว่าการจองนี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [booking] = await db.query(`
            SELECT b.*, b.assigned_room_id 
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            WHERE b.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (booking.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์ลบการจองนี้' });
        }

        // เริ่ม Transaction
        await db.query('START TRANSACTION');

        try {
            // ถ้ามีห้องที่ assign ไว้ ให้ปลดล็อค
            if (booking[0].assigned_room_id) {
                await db.query(
                    'UPDATE rooms SET is_available = 1 WHERE id = ?',
                    [booking[0].assigned_room_id]
                );
            }

            // ลบการจอง
            await db.query('DELETE FROM bookings WHERE id = ?', [id]);

            // Commit Transaction
            await db.query('COMMIT');

            res.json({ message: 'ลบการจองสำเร็จ' });
        } catch (error) {
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Error deleting booking:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 4. API Dashboard Stats
// ==========================================
router.get('/stats', oAuth, async (req, res) => {
    try {
        const ownerId = req.user.id;
        
        // ดึงจำนวนที่พัก
        const [hostels] = await db.query(
            'SELECT COUNT(*) as count FROM hostels WHERE owner_id = ?', 
            [ownerId]
        );
        
        // ดึงยอดจองและรายได้
        const [bookings] = await db.query(`
            SELECT 
                COUNT(*) as total_bookings,
                SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END) as pending_bookings,
                SUM(CASE WHEN b.status = 'confirmed' THEN b.total_price ELSE 0 END) as total_revenue
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            WHERE h.owner_id = ?
        `, [ownerId]);

        res.json({
            totalHostels: hostels[0].count,
            totalBookings: bookings[0].total_bookings || 0,
            pendingBookings: bookings[0].pending_bookings || 0,
            totalRevenue: parseFloat(bookings[0].total_revenue) || 0
        });
    } catch (error) {
        console.error('Error stats:', error);
        res.status(500).json({ message: 'Error fetching stats' });
    }
});

// ==========================================
// 5. API ดึงที่พัก (เฉพาะของ owner) พร้อมคำนวณห้องว่าง
// ==========================================
router.get('/hostels', oAuth, async (req, res) => {
    try {
        const ownerId = req.user.id;
        
        // Query แบบใหม่ที่คำนวณจำนวนห้องจากตาราง rooms
        const query = `
            SELECT 
                h.*,
                u.name as owner_name,
                
                -- นับจำนวนห้องทั้งหมด
                COUNT(r.id) as total_rooms,
                
                -- นับจำนวนห้องว่าง (คำนวณจริงจากตาราง rooms)
                SUM(CASE WHEN r.is_available = 1 THEN 1 ELSE 0 END) as available_rooms,
                
                -- นับจำนวนห้องไม่ว่าง
                SUM(CASE WHEN r.is_available = 0 THEN 1 ELSE 0 END) as occupied_rooms,
                
                -- คะแนนเฉลี่ยจากรีวิว (ใช้จากตาราง hostels ที่คำนวณไว้แล้ว)
                COALESCE(h.average_rating, 0) as average_rating,
                COALESCE(h.total_reviews, 0) as total_reviews
                
            FROM hostels h
            LEFT JOIN rooms r ON h.id = r.hostel_id
            LEFT JOIN users u ON h.owner_id = u.id
            
            WHERE h.owner_id = ?
            
            GROUP BY h.id, h.name, h.location, h.price, h.image_url, h.latitude, 
                     h.longitude, h.address, h.phone, h.check_in_time, h.check_out_time, 
                     h.facilities, h.description, h.owner_id, u.name, h.average_rating, 
                     h.total_reviews, h.created_at, h.adult_price, h.child_price, 
                     h.room_type, h.max_guests_per_room
            
            ORDER BY h.id
        `;
        
        const [results] = await db.query(query, [ownerId]);
        res.json(results);
        
    } catch (error) {
        console.error('Error fetching hostels:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลที่พัก' });
    }
});

// ==========================================
// 5.1 API ดึงรายการห้องของที่พัก (สำหรับดูสถานะห้อง)
// ==========================================
router.get('/hostels/:hostelId/rooms', oAuth, async (req, res) => {
    try {
        const { hostelId } = req.params;
        const ownerId = req.user.id;
        
        // ตรวจสอบว่าเป็นเจ้าของที่พักนี้หรือไม่
        const [hostelCheck] = await db.query(
            'SELECT id FROM hostels WHERE id = ? AND owner_id = ?',
            [hostelId, ownerId]
        );
        
        if (hostelCheck.length === 0) {
            return res.status(403).json({ 
                message: 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้' 
            });
        }
        
        // ดึงข้อมูลห้องทั้งหมด เรียงตามห้องว่างก่อน
        const roomsQuery = `
            SELECT 
                id,
                hostel_id,
                room_number,
                room_type,
                floor,
                max_guests,
                price_per_night,
                is_available,
                description,
                amenities,
                created_at,
                updated_at
            FROM rooms
            WHERE hostel_id = ?
            ORDER BY 
                CASE 
                    WHEN is_available = 1 THEN 0 
                    ELSE 1 
                END,
                floor ASC, 
                room_number ASC
        `;
        
        const [rooms] = await db.query(roomsQuery, [hostelId]);
        
        res.json(rooms);
        
    } catch (error) {
        console.error('Error fetching rooms:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาดในการดึงข้อมูลห้อง' });
    }
});

// ==========================================
// 6. API อัพเดทข้อมูลที่พัก
// ==========================================
router.put('/hostels/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;
        const { total_rooms, available_rooms, adult_price, child_price, room_type, max_guests_per_room } = req.body;

        // ตรวจสอบว่าที่พักนี้เป็นของ owner คนนี้หรือไม่
        const [hostel] = await db.query(
            'SELECT * FROM hostels WHERE id = ? AND owner_id = ?',
            [id, ownerId]
        );

        if (hostel.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์แก้ไขที่พักนี้' });
        }

        await db.query(`
            UPDATE hostels 
            SET total_rooms = ?, 
                available_rooms = ?, 
                adult_price = ?, 
                child_price = ?,
                room_type = ?,
                max_guests_per_room = ?
            WHERE id = ? AND owner_id = ?
        `, [total_rooms, available_rooms, adult_price, child_price, room_type, max_guests_per_room, id, ownerId]);

        res.json({ message: 'อัพเดทข้อมูลสำเร็จ' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 7. API ดึง Feedback (เฉพาะของ owner)
// ==========================================
router.get('/feedback', oAuth, async (req, res) => {
    try {
        const ownerId = req.user.id;
        
        // ดึง feedback ผ่าน booking -> hostel -> owner
        const sql = `
            SELECT 
                f.*,
                h.name as hostel_name,
                u.name as user_name,
                u.email as user_email
            FROM feedback f
            LEFT JOIN bookings b ON f.booking_id = b.id
            LEFT JOIN hostels h ON b.hostel_id = h.id
            JOIN users u ON f.user_id = u.id
            WHERE h.owner_id = ? OR (f.booking_id IS NULL AND h.owner_id = ?)
            ORDER BY f.created_at DESC
        `;
        const [results] = await db.query(sql, [ownerId, ownerId]);
        res.json(results);
    } catch (error) {
        console.error('Error:', error);
        res.json([]);
    }
});

// ==========================================
// 8. API อัพเดทสถานะ Feedback
// ==========================================
router.patch('/feedback/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const ownerId = req.user.id;

        // ตรวจสอบว่า feedback นี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [feedback] = await db.query(`
            SELECT f.* FROM feedback f
            LEFT JOIN bookings b ON f.booking_id = b.id
            LEFT JOIN hostels h ON b.hostel_id = h.id
            WHERE f.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (feedback.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์แก้ไข feedback นี้' });
        }

        await db.query('UPDATE feedback SET status = ? WHERE id = ?', [status, id]);
        res.json({ message: 'อัพเดทสถานะสำเร็จ' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 9. API ลบ Feedback
// ==========================================
router.delete('/feedback/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        // ตรวจสอบว่า feedback นี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [feedback] = await db.query(`
            SELECT f.* FROM feedback f
            LEFT JOIN bookings b ON f.booking_id = b.id
            LEFT JOIN hostels h ON b.hostel_id = h.id
            WHERE f.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (feedback.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์ลบ feedback นี้' });
        }

        await db.query('DELETE FROM feedback WHERE id = ?', [id]);
        res.json({ message: 'ลบ feedback สำเร็จ' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 10. API ดึงห้องพักของที่พัก
// ==========================================
router.get('/hostels/:hostelId/rooms', oAuth, async (req, res) => {
    try {
        const { hostelId } = req.params;
        const ownerId = req.user.id;

        // ตรวจสอบว่าที่พักนี้เป็นของ owner คนนี้หรือไม่
        const [hostel] = await db.query(
            'SELECT * FROM hostels WHERE id = ? AND owner_id = ?',
            [hostelId, ownerId]
        );

        if (hostel.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้' });
        }

        const [rooms] = await db.query(
            'SELECT * FROM rooms WHERE hostel_id = ? ORDER BY room_number',
            [hostelId]
        );

        res.json(rooms);
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 11. API เพิ่มห้องพัก
// ==========================================
router.post('/hostels/:hostelId/rooms', oAuth, async (req, res) => {
    try {
        const { hostelId } = req.params;
        const ownerId = req.user.id;
        const { room_number, room_type, max_guests, price_per_night, is_available, description } = req.body;

        // ตรวจสอบว่าที่พักนี้เป็นของ owner คนนี้หรือไม่
        const [hostel] = await db.query(
            'SELECT * FROM hostels WHERE id = ? AND owner_id = ?',
            [hostelId, ownerId]
        );

        if (hostel.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์เพิ่มห้องพักนี้' });
        }

        const [result] = await db.query(`
            INSERT INTO rooms (hostel_id, room_number, room_type, max_guests, price_per_night, is_available, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [hostelId, room_number, room_type, max_guests, price_per_night, is_available, description]);

        res.json({ message: 'เพิ่มห้องพักสำเร็จ', id: result.insertId });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 12. API อัพเดทห้องพัก
// ==========================================
router.put('/rooms/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;
        const { room_number, room_type, max_guests, price_per_night, is_available, description } = req.body;

        // ตรวจสอบว่าห้องนี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [room] = await db.query(`
            SELECT r.* FROM rooms r
            JOIN hostels h ON r.hostel_id = h.id
            WHERE r.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (room.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์แก้ไขห้องพักนี้' });
        }

        await db.query(`
            UPDATE rooms 
            SET room_number = ?, room_type = ?, max_guests = ?, 
                price_per_night = ?, is_available = ?, description = ?
            WHERE id = ?
        `, [room_number, room_type, max_guests, price_per_night, is_available, description, id]);

        res.json({ message: 'อัพเดทห้องพักสำเร็จ' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 13. API ลบห้องพัก
// ==========================================
router.delete('/rooms/:id', oAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const ownerId = req.user.id;

        // ตรวจสอบว่าห้องนี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [room] = await db.query(`
            SELECT r.* FROM rooms r
            JOIN hostels h ON r.hostel_id = h.id
            WHERE r.id = ? AND h.owner_id = ?
        `, [id, ownerId]);

        if (room.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์ลบห้องพักนี้' });
        }

        await db.query('DELETE FROM rooms WHERE id = ?', [id]);
        res.json({ message: 'ลบห้องพักสำเร็จ' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

// ==========================================
// 14. API Assign ห้องให้กับการจอง (พร้อมอัพเดทสถานะ)
// ==========================================
router.patch('/bookings/:bookingId/assign-room', oAuth, async (req, res) => {
    try {
        const { bookingId } = req.params;
        const { room_id } = req.body;
        const ownerId = req.user.id;

        // ตรวจสอบว่าการจองนี้เป็นของที่พักของ owner คนนี้หรือไม่
        const [booking] = await db.query(`
            SELECT b.*, h.name as hostel_name, b.assigned_room_id as old_room_id
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            WHERE b.id = ? AND h.owner_id = ?
        `, [bookingId, ownerId]);

        if (booking.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์จัดการการจองนี้' });
        }

        const oldRoomId = booking[0].old_room_id;

        // ตรวจสอบว่าห้องนี้เป็นของที่พักเดียวกันหรือไม่ (ถ้ามี room_id)
        if (room_id) {
            const [room] = await db.query(`
                SELECT r.* FROM rooms r
                WHERE r.id = ? AND r.hostel_id = ?
            `, [room_id, booking[0].hostel_id]);

            if (room.length === 0) {
                return res.status(400).json({ message: 'ห้องนี้ไม่ได้อยู่ในที่พักที่จอง' });
            }

            // ตรวจสอบว่าห้องว่างหรือไม่ (ยกเว้นถ้าเป็นห้องเดิม)
            if (!room[0].is_available && room_id !== oldRoomId) {
                return res.status(400).json({ message: 'ห้องนี้ไม่ว่าง' });
            }
        }

        // เริ่ม Transaction
        await db.query('START TRANSACTION');

        try {
            // 1. ถ้ามีห้องเก่า ให้ปลดล็อค (set is_available = 1)
            if (oldRoomId && oldRoomId !== room_id) {
                await db.query(
                    'UPDATE rooms SET is_available = 1 WHERE id = ?',
                    [oldRoomId]
                );
            }

            // 2. Assign ห้องใหม่
            await db.query(
                'UPDATE bookings SET assigned_room_id = ? WHERE id = ?',
                [room_id || null, bookingId]
            );

            // 3. ถ้ามีห้องใหม่ ให้ล็อคห้อง (set is_available = 0)
            if (room_id) {
                await db.query(
                    'UPDATE rooms SET is_available = 0 WHERE id = ?',
                    [room_id]
                );
            }

            // Commit Transaction
            await db.query('COMMIT');

            res.json({ 
                message: room_id ? 'จัดห้องสำเร็จ' : 'ยกเลิกการจัดห้อง',
                booking_id: bookingId,
                room_id: room_id || null,
                old_room_id: oldRoomId
            });
        } catch (error) {
            // Rollback ถ้าเกิด error
            await db.query('ROLLBACK');
            throw error;
        }
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด: ' + error.message });
    }
});

// ==========================================
// 15. API ดึงห้องว่างสำหรับการจอง
// ==========================================
router.get('/bookings/:bookingId/available-rooms', oAuth, async (req, res) => {
    try {
        const { bookingId } = req.params;
        const ownerId = req.user.id;

        // ดึงข้อมูลการจอง
        const [booking] = await db.query(`
            SELECT b.*, h.name as hostel_name
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            WHERE b.id = ? AND h.owner_id = ?
        `, [bookingId, ownerId]);

        if (booking.length === 0) {
            return res.status(403).json({ message: 'คุณไม่มีสิทธิ์เข้าถึงข้อมูลนี้' });
        }

        const bookingData = booking[0];

        // ดึงห้องทั้งหมดของที่พักนี้
        const [rooms] = await db.query(`
            SELECT r.*,
                CASE 
                    WHEN EXISTS (
                        SELECT 1 FROM bookings b2
                        WHERE b2.assigned_room_id = r.id
                        AND b2.status != 'cancelled'
                        AND b2.id != ?
                        AND (
                            (b2.check_in <= ? AND b2.check_out > ?)
                            OR (b2.check_in < ? AND b2.check_out >= ?)
                            OR (b2.check_in >= ? AND b2.check_out <= ?)
                        )
                    ) THEN 0
                    ELSE r.is_available
                END as is_available_for_booking
            FROM rooms r
            WHERE r.hostel_id = ?
            ORDER BY r.room_number
        `, [
            bookingId,
            bookingData.check_in, bookingData.check_in,
            bookingData.check_out, bookingData.check_out,
            bookingData.check_in, bookingData.check_out,
            bookingData.hostel_id
        ]);

        res.json(rooms);
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'เกิดข้อผิดพลาด' });
    }
});

module.exports = router;