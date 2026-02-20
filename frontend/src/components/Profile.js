import React from 'react';

function Profile({ user }) {
  return (
    <div style={{maxWidth: '600px', margin: '2rem auto'}}>
      <div className="card">
        <div className="card-header">
          <h2>👤 ข้อมูลส่วนตัว</h2>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">ชื่อ-นามสกุล</label>
            <p style={{fontSize: '1.1rem', fontWeight: 'bold', color: '#333'}}>{user.name}</p>
          </div>

          <div className="form-group">
            <label className="form-label">อีเมล</label>
            <p style={{fontSize: '1.1rem', fontWeight: 'bold', color: '#333'}}>{user.email}</p>
          </div>

          <div className="form-group">
            <label className="form-label">เบอร์โทรศัพท์</label>
            <p style={{fontSize: '1.1rem', fontWeight: 'bold', color: '#333'}}>{user.phone}</p>
          </div>

          <div style={{marginTop: '2rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px'}}>
            <p style={{color: '#666', marginBottom: '0.5rem'}}>สถานะบัญชี</p>
            <span className="badge badge-success">✓ ยืนยันแล้ว</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;