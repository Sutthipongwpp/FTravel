const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function createAdmin() {
  try {
    // เชื่อมต่อฐานข้อมูล
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    console.log('✅ เชื่อมต่อฐานข้อมูลสำเร็จ');

    // สร้าง hash password
    const password = '68426842';
    const hashedPassword = await bcrypt.hash(password, 10);

    // ข้อมูล Admin
    const adminData = {
      name: 'Admin System',
      email: 'admin@travel.com',
      password: hashedPassword,
      phone: '091-111-1111',
      role: 'admin'
    };

    // ตรวจสอบว่ามี admin อยู่แล้วหรือไม่
    const [existing] = await connection.query(
      'SELECT * FROM users WHERE email = ?',
      [adminData.email]
    );

    if (existing.length > 0) {
      console.log('⚠️  Admin account already exists!');
      console.log('Email:', adminData.email);
      console.log('Password: 68426842');
      
      // อัพเดทรหัสผ่านใหม่
      const updatePassword = await bcrypt.hash('68426842', 10);
      await connection.query(
        'UPDATE users SET password = ? WHERE email = ?',
        [updatePassword, adminData.email]
      );
      console.log('✅ Password has been reset to: 68426842');
    } else {
      // สร้าง admin ใหม่
      await connection.query(
        'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
        [adminData.name, adminData.email, adminData.password, adminData.phone, adminData.role]
      );

      console.log('\n🎉 Admin account created successfully!');
      console.log('=====================================');
      console.log('Email:', adminData.email);
      console.log('Password: 68426842');
      console.log('=====================================');
    }

    await connection.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createAdmin();