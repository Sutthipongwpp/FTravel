const nodemailer = require('nodemailer');

// สร้าง transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// ฟังก์ชันส่งอีเมลรีเซ็ตรหัสผ่าน
const sendPasswordResetEmail = async (email, resetToken) => {
  const resetUrl = `http://localhost:3000/reset-password/${resetToken}`;

  const mailOptions = {
    from: `"Travel Booking System" <${process.env.EMAIL_FROM}>`,
    to: email,
    subject: '🔐 รีเซ็ตรหัสผ่าน - Travel Booking System',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f9f9f9;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 10px 10px 0 0;
          }
          .content {
            background: white;
            padding: 30px;
            border-radius: 0 0 10px 10px;
          }
          .button {
            display: inline-block;
            padding: 15px 30px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 20px 0;
            font-weight: bold;
          }
          .footer {
            text-align: center;
            color: #666;
            font-size: 12px;
            margin-top: 20px;
          }
          .warning {
            background: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
            border-radius: 5px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 รีเซ็ตรหัสผ่าน</h1>
          </div>
          <div class="content">
            <h2>สวัสดีค่ะ!</h2>
            <p>คุณได้ขอรีเซ็ตรหัสผ่านสำหรับบัญชี Travel Booking System</p>
            
            <p>กดปุ่มด้านล่างเพื่อตั้งรหัสผ่านใหม่:</p>
            
            <div style="text-align: center;">
              <a href="${resetUrl}" class="button">รีเซ็ตรหัสผ่าน</a>
            </div>
            
            <p>หรือคัดลอกลิงก์นี้ไปวางในเบราว์เซอร์:</p>
            <p style="background: #f0f0f0; padding: 10px; border-radius: 5px; word-break: break-all;">
              ${resetUrl}
            </p>
            
            <div class="warning">
              <strong>⚠️ หมายเหตุสำคัญ:</strong>
              <ul>
                <li>ลิงก์นี้จะหมดอายุใน <strong>1 ชั่วโมง</strong></li>
                <li>หากคุณไม่ได้ขอรีเซ็ตรหัสผ่าน กรุณาเพิกเฉยอีเมลนี้</li>
                <li>อย่าแชร์ลิงก์นี้กับผู้อื่น</li>
              </ul>
            </div>
            
            <p>ขอบคุณที่ใช้บริการ Travel Booking System</p>
          </div>
          <div class="footer">
            <p>© 2024 Travel Booking System. All rights reserved.</p>
            <p>หากมีปัญหา กรุณาติดต่อ support@travelbooking.com</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log('✅ ส่งอีเมลสำเร็จไปที่:', email);
    return { success: true };
  } catch (error) {
    console.error('❌ ส่งอีเมลไม่สำเร็จ:', error);
    throw error;
  }
};

module.exports = { sendPasswordResetEmail };