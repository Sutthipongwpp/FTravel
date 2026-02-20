const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkAdmin() {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME
    });

    const [admins] = await connection.query(
      'SELECT id, name, email, role FROM users WHERE role = "admin"'
    );

    if (admins.length === 0) {
      console.log('❌ ไม่พบ Admin account');
    } else {
      console.log('✅ พบ Admin account:');
      console.table(admins);
    }

    await connection.end();
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkAdmin();