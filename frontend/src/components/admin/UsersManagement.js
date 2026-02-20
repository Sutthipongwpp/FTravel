import React, { useState, useEffect } from 'react';
import axios from 'axios';

function UsersManagement({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
  const [resetPasswordUser, setResetPasswordUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`คุณต้องการลบผู้ใช้ "${userName}" ใช่หรือไม่?`)) return;

    try {
      await axios.delete(`http://localhost:5000/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบผู้ใช้สำเร็จ');
      fetchUsers();
    } catch (error) {
      alert('เกิดข้อผิดพลาด: ' + (error.response?.data?.message || 'ไม่สามารถลบได้'));
    }
  };

  const handleViewDetails = async (userId) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedUser(response.data);
    } catch (error) {
      alert('ไม่สามารถดูข้อมูลได้');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      phone: user.phone
    });
  };

  const handleUpdateUser = async () => {
    try {
      await axios.patch(
        `http://localhost:5000/api/admin/users/${editingUser.id}`,
        editForm,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('อัพเดทข้อมูลสำเร็จ');
      setEditingUser(null);
      fetchUsers();
    } catch (error) {
      alert('เกิดข้อผิดพลาด: ' + (error.response?.data?.message || 'ไม่สามารถอัพเดทได้'));
    }
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 8) {
      alert('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }

    if (!window.confirm(`คุณต้องการรีเซ็ตรหัสผ่านของ "${resetPasswordUser.name}" ใช่หรือไม่?`)) return;

    try {
      const response = await axios.patch(
        `http://localhost:5000/api/admin/users/${resetPasswordUser.id}/reset-password`,
        { new_password: newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      alert(`รีเซ็ตรหัสผ่านสำเร็จ!\n\nรหัสผ่านใหม่: ${response.data.new_password}\n\nกรุณาบันทึกรหัสผ่านนี้`);
      setResetPasswordUser(null);
      setNewPassword('');
    } catch (error) {
      alert('เกิดข้อผิดพลาด: ' + (error.response?.data?.message || 'ไม่สามารถรีเซ็ตได้'));
    }
  };

  const generateRandomPassword = () => {
    const length = 8;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    setNewPassword(password);
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">การจัดการผู้ใช้</h1>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>ชื่อ</th>
              <th>อีเมล</th>
              <th>เบอร์</th>
              <th>ยอดจองทั้งหมด</th>
              <th>การใช้จ่ายทั้งหมด</th>
              <th>เข้าร่วม</th>
              <th>การดำเนินการ</th>
            </tr>
          </thead>
          <tbody>
            {users.filter(u => u.role === 'user').map((user) => (
              <tr key={user.id}>
                <td>#{user.id}</td>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td>{user.phone}</td>
                <td>{user.total_bookings}</td>
                <td>฿{parseFloat(user.total_spent || 0).toLocaleString()}</td>
                <td>{new Date(user.created_at).toLocaleDateString('th-TH')}</td>
                <td>
                  <div style={{display: 'flex', gap: '0.3rem', flexWrap: 'wrap'}}>
                    <button 
                      onClick={() => handleViewDetails(user.id)}
                      className="btn-sm btn-info"
                    >
                      ดู
                    </button>
                    <button 
                      onClick={() => handleEditUser(user)}
                      className="btn-sm btn-warning"
                    >
                      แก้ไข
                    </button>
                    <button 
                      onClick={() => setResetPasswordUser(user)}
                      className="btn-sm"
                      style={{background: '#9c27b0', color: 'white'}}
                    >
                      รีเซ็ต รหัส
                    </button>
                    <button 
                      onClick={() => handleDeleteUser(user.id, user.name)}
                      className="btn-sm btn-danger"
                    >
                      ลบ
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>👤 รายละเอียดผู้ใช้</h2>
            <div className="user-details">
              <p><strong>ชื่อ:</strong> {selectedUser.user.name}</p>
              <p><strong>อีเมล:</strong> {selectedUser.user.email}</p>
              <p><strong>เบอร์:</strong> {selectedUser.user.phone}</p>
              <p><strong>เข้าร่วม:</strong> {new Date(selectedUser.user.created_at).toLocaleDateString('th-TH')}</p>
            </div>
            <h3 style={{marginTop: '1.5rem', marginBottom: '1rem'}}>📅 ประวัติการจอง</h3>
            <div className="bookings-list">
              {selectedUser.bookings.length === 0 ? (
                <p>ยังไม่มีการจอง</p>
              ) : (
                selectedUser.bookings.map((booking) => (
                  <div key={booking.id} className="booking-item">
                    <p><strong>{booking.hostel_name}</strong></p>
                    <p>{new Date(booking.check_in).toLocaleDateString('th-TH')} - {new Date(booking.check_out).toLocaleDateString('th-TH')}</p>
                    <p>฿{parseFloat(booking.total_price).toLocaleString()} - <span className={`status-badge status-${booking.status}`}>{booking.status}</span></p>
                  </div>
                ))
              )}
            </div>
            <button onClick={() => setSelectedUser(null)} className="btn-primary" style={{marginTop: '1rem'}}>
              ปิด
            </button>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>✏️ แก้ไขผู้ใช้</h2>
            
            <div className="form-group">
              <label className="form-label">ชื่อ</label>
              <input
                type="text"
                className="form-control"
                value={editForm.name}
                onChange={(e) => setEditForm({...editForm, name: e.target.value})}
              />
            </div> 

            <div className="form-group">
              <label className="form-label">อีเมล</label>
              <input
                type="email"
                className="form-control"
                value={editForm.email}
                onChange={(e) => setEditForm({...editForm, email: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label className="form-label">เบอร์</label>
              <input
                type="tel"
                className="form-control"
                value={editForm.phone}
                onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
              />
            </div>

            <div style={{display: 'flex', gap: '1rem', marginTop: '1rem'}}>
              <button onClick={handleUpdateUser} className="btn-primary">
                บันทึกการเปลี่ยนแปลง
              </button>
              <button onClick={() => setEditingUser(null)} className="btn-secondary">
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPasswordUser && (
        <div className="modal-overlay" onClick={() => setResetPasswordUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>🔐 รีเซ็ตรหัสผ่าน</h2>
            <p style={{marginBottom: '1.5rem', color: '#666'}}>
              รีเซ็ตรหัสผ่านของ: <strong>{resetPasswordUser.name}</strong>
            </p>

            <div className="form-group">
              <label className="form-label">รหัสผ่านใหม่</label>
              <div style={{display: 'flex', gap: '0.5rem'}}>
                <input
                  type="text"
                  className="form-control"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="ป้อนรหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)"
                />
                <button 
                  onClick={generateRandomPassword}
                  className="btn-secondary"
                  style={{whiteSpace: 'nowrap'}}
                >
                  🎲 สุ่ม
                </button>
              </div>
              <small style={{color: '#666', marginTop: '0.5rem', display: 'block'}}>
                คลิก "สุ่ม" เพื่อสร้างรหัสผ่านอัตโนมัติ
              </small>
            </div>

            <div style={{
              background: '#fff3cd',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1rem',
              border: '1px solid #ffc107'
            }}>
              <p style={{margin: 0, color: '#856404', fontSize: '0.9rem'}}>
                ⚠️ <strong>คำเตือน:</strong> กรุณาบันทึกรหัสผ่านใหม่ก่อนปิดหน้าต่างนี้ เพราะจะไม่สามารถดูได้อีก
              </p>
            </div>

            <div style={{display: 'flex', gap: '1rem'}}>
              <button onClick={handleResetPassword} className="btn-primary">
                🔑 รีเซ็ตรหัสผ่าน
              </button>
              <button onClick={() => {
                setResetPasswordUser(null);
                setNewPassword('');
              }} className="btn-secondary">
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UsersManagement;