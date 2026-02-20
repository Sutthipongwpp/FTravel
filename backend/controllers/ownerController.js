// backend/controllers/ownerController.js

// *** จุดสังเกต: เช็คว่าไฟล์ db ของคุณอยู่ที่ไหน ถ้า Error ให้แก้บรรทัดนี้ ***
// ส่วนใหญ่จะอยู่ที่ ../config/db หรือ ../db
const db = require('../config/db'); 

exports.getOwnerBookings = async (req, res) => {
    try {
        // ดึง ID ของ Owner จาก Token ที่ Login เข้ามา
        const ownerId = req.user.id; 

        // SQL: ดึงการจอง -> เชื่อมไปหาที่พัก -> เช็คว่าเป็นของ Owner คนนี้หรือไม่?
        const sql = `
            SELECT 
                b.id, 
                b.check_in, 
                b.check_out, 
                b.guests, 
                b.total_price, 
                b.status, 
                b.admin_note, 
                b.rooms_booked,
                h.name AS hostel_name, 
                u.name AS user_name, 
                u.email AS user_email, 
                u.phone AS user_phone
            FROM bookings b
            JOIN hostels h ON b.hostel_id = h.id
            JOIN users u ON b.user_id = u.id
            WHERE h.owner_id = ?
            ORDER BY b.created_at DESC
        `;

        // ใช้ db.execute หรือ db.query ตามรูปแบบโปรเจกต์คุณ (ส่วนใหญ่ mysql2 ใช้ execute)
        const [bookings] = await db.execute(sql, [ownerId]);
        
        res.status(200).json(bookings);

    } catch (error) {
        console.error("Error getting owner bookings:", error);
        res.status(500).json({ message: "เกิดข้อผิดพลาดในการดึงข้อมูลการจอง" });
    }
};