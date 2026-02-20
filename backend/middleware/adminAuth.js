const jwt = require('jsonwebtoken');
const db = require('../config/database');

const adminAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'กรุณาเข้าสู่ระบบ' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // ตรวจสอบว่าเป็น admin หรือไม่
    const [users] = await db.query('SELECT role FROM users WHERE id = ?', [decoded.id]);
    
    if (users.length === 0 || users[0].role !== 'admin') {
      return res.status(403).json({ message: 'คุณไม่มีสิทธิ์เข้าถึง' });
    }

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Token ไม่ถูกต้อง' });
  }
};

module.exports = adminAuth;