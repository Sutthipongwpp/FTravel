import React, { useState, useEffect } from 'react';
import axios from 'axios';

function BookingsManagement({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingBooking, setEditingBooking] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/bookings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const handleUpdateStatus = async () => {
    try {
      await axios.patch(
        `http://localhost:5000/api/admin/bookings/${editingBooking.id}/status`,
        { status: newStatus, admin_note: adminNote },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('อัพเดทสถานะสำเร็จ');
      setEditingBooking(null);
      fetchBookings();
    } catch (error) {
      alert('เกิดข้อผิดพลาด');
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('คุณต้องการลบการจองนี้ใช่หรือไม่?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/admin/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบการจองสำเร็จ');
      fetchBookings();
    } catch (error) {
      alert('เกิดข้อผิดพลาด');
    }
  };

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setNewStatus(booking.status);
    setAdminNote(booking.admin_note || '');
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">การจัดการการจอง</h1>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>ผู้ใช้</th>
              <th>อีเมล</th>
              <th>โฮสเทล</th>
              <th>เช็คอิน</th>
              <th>เช็คเอาท์</th>
              <th>ผู้เข้าพัก</th>
              <th>ราคา</th>
              <th>สถานะ</th>
              <th>การดำเนินการ</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td>#{booking.id}</td>
                <td>{booking.user_name}</td>
                <td>{booking.user_email}</td>
                <td>{booking.hostel_name}</td>
                <td>{new Date(booking.check_in).toLocaleDateString('th-TH')}</td>
                <td>{new Date(booking.check_out).toLocaleDateString('th-TH')}</td>
                <td>{booking.guests}</td>
                <td>฿{parseFloat(booking.total_price).toLocaleString()}</td>
                <td>
                  <span className={`status-badge status-${booking.status}`}>
                    {booking.status}
                  </span>
                </td>
                <td>
                  <button 
                    onClick={() => openEditModal(booking)}
                    className="btn-sm btn-warning"
                    style={{marginRight: '0.5rem'}}
                  >
                    แก้ไข
                  </button>
                  <button 
                    onClick={() => handleDeleteBooking(booking.id)}
                    className="btn-sm btn-danger"
                  >
                    ลบ
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Status Modal */}
      {editingBooking && (
        <div className="modal-overlay" onClick={() => setEditingBooking(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>✏️ แก้ไขการจอง #{editingBooking.id}</h2>
            
            <div className="form-group">
              <label className="form-label">สถานะ</label>
              <select 
                className="form-control"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <option value="pending">รอดำเนินการ</option>
                <option value="confirmed">ยืนยันแล้ว</option>
                <option value="cancelled">ยกเลิก</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">หมายเหตุผู้ดูแลระบบ</label>
              <textarea
                className="form-control"
                rows="3"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder=""
              />
            </div>

            <div style={{display: 'flex', gap: '1rem', marginTop: '1rem'}}>
              <button onClick={handleUpdateStatus} className="btn-primary">
                บันทึกการเปลี่ยนแปลง
              </button>
              <button onClick={() => setEditingBooking(null)} className="btn-secondary">
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default BookingsManagement;