const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../config/database');

// Route สำหรับสร้าง admin (ควรลบหรือปิดการใช้งานหลังจากสร้างเสร็จ)
router.post('/create-admin', async (_req, res) => {
  try {
    const adminEmail = 'admin@travel.com';
    const adminPassword = '68426842';

    // ตรวจสอบว่ามี admin อยู่แล้วหรือไม่
    const [existing] = await db.query('SELECT * FROM users WHERE email = ?', [adminEmail]);

    if (existing.length > 0) {
      return res.status(400).json({ 
        message: 'Admin account already exists!',
        email: adminEmail,
        note: 'Use password: 68426842'
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // สร้าง admin
    await db.query(
      'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
      ['Admin System', adminEmail, hashedPassword, '091-111-1111', 'admin']
    );

    res.json({
      success: true,
      message: 'Admin account created successfully!',
      credentials: {
        email: adminEmail,
        password: adminPassword
      },
      warning: 'Please delete or disable this route after setup!'
    });
  } catch (error) {
    res.status(500).json({ 
      success: false,
      message: 'Error creating admin',
      error: error.message 
    });
  }
});

module.exports = router;