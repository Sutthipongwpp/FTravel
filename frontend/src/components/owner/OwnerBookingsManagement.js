import React, { useState, useEffect } from 'react';
import axios from 'axios';

function OwnerBookingsManagement({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [editingBooking, setEditingBooking] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [adminNote, setAdminNote] = useState('');
  
  // Room Assignment States
  const [assigningRoom, setAssigningRoom] = useState(null);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/owner/bookings', {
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
        `http://localhost:5000/api/owner/bookings/${editingBooking.id}`,
        { status: newStatus, admin_note: adminNote },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('อัพเดทสถานะสำเร็จ');
      setEditingBooking(null);
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const handleDeleteBooking = async (bookingId) => {
    if (!window.confirm('คุณต้องการลบการจองนี้ใช่หรือไม่?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/owner/bookings/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบการจองสำเร็จ');
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const openEditModal = (booking) => {
    setEditingBooking(booking);
    setNewStatus(booking.status);
    setAdminNote(booking.admin_note || '');
  };

  // Room Assignment Functions
  const openRoomAssignment = async (booking) => {
    setAssigningRoom(booking);
    setSelectedRoom(booking.assigned_room_id || '');
    setLoadingRooms(true);

    try {
      const response = await axios.get(
        `http://localhost:5000/api/owner/bookings/${booking.id}/available-rooms`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAvailableRooms(response.data);
    } catch (error) {
      console.error('Error:', error);
      alert('ไม่สามารถดึงข้อมูลห้องได้');
    } finally {
      setLoadingRooms(false);
    }
  };

  const handleAssignRoom = async () => {
    try {
      await axios.patch(
        `http://localhost:5000/api/owner/bookings/${assigningRoom.id}/assign-room`,
        { room_id: selectedRoom || null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      alert(selectedRoom ? 'จัดห้องสำเร็จ' : 'ยกเลิกการจัดห้องสำเร็จ');
      setAssigningRoom(null);
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const getFilteredBookings = () => {
    if (filterStatus === 'all') return bookings;
    return bookings.filter(b => b.status === filterStatus);
  };

  const filteredBookings = getFilteredBookings();

  const stats = {
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">จัดการจอง</h1>

      {/* Stats */}
      <div className="stats-grid" style={{marginBottom: '2rem'}}>
        <div className="stat-card stat-blue">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <h3>{stats.total}</h3>
            <p>ทั้งหมด</p>
          </div>
        </div>
        <div className="stat-card stat-orange">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <h3>{stats.pending}</h3>
            <p>รอดำเนินการ</p>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>{stats.confirmed}</h3>
            <p>ยืนยันแล้ว</p>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">❌</div>
          <div className="stat-info">
            <h3>{stats.cancelled}</h3>
            <p>ยกเลิก</p>
          </div>
        </div>
      </div>

      {/* Filter */}
      <div className="form-group" style={{marginBottom: '2rem'}}>
        <label className="form-label">กรองตามสถานะ</label>
        <select 
          className="form-control"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{maxWidth: '300px'}}
        >
          <option value="all">ทั้งหมด</option>
          <option value="pending">รอดำเนินการ</option>
          <option value="confirmed">ยืนยันแล้ว</option>
          <option value="cancelled">ยกเลิก</option>
        </select>
      </div>

      {/* Bookings Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>ที่พัก</th>
              <th>ผู้จอง</th>
              <th>ติดต่อ</th>
              <th>เช็คอิน</th>
              <th>เช็คเอาท์</th>
              <th>ผู้เข้าพัก</th>
              <th>ห้องที่จัด</th>
              <th>ราคา</th>
              <th>สถานะ</th>
              <th>การดำเนินการ</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.map((booking) => {
              const checkIn = new Date(booking.check_in);
              const checkOut = new Date(booking.check_out);
              const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
              
              return (
                <tr key={booking.id}>
                  <td>#{booking.id}</td>
                  <td>
                    <div style={{fontWeight: 'bold'}}>{booking.hostel_name}</div>
                  </td>
                  <td>
                    <div style={{fontWeight: 'bold'}}>{booking.user_name}</div>
                  </td>
                  <td>
                    <div style={{fontSize: '0.9rem'}}>
                      <div>📧 {booking.user_email}</div>
                      <div>📱 {booking.user_phone}</div>
                    </div>
                  </td>
                  <td>{checkIn.toLocaleDateString('th-TH')}</td>
                  <td>{checkOut.toLocaleDateString('th-TH')}</td>
                  <td>
                    <div>{booking.guests} คน</div>
                    <div style={{fontSize: '0.85rem', color: '#666'}}>({nights} คืน)</div>
                  </td>
                  <td>
                    {booking.assigned_room_id ? (
                      <span style={{
                        padding: '0.3rem 0.6rem',
                        background: '#d4edda',
                        color: '#155724',
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        fontWeight: 'bold'
                      }}>
                        ห้อง {booking.room_number || booking.assigned_room_id}
                      </span>
                    ) : (
                      <span style={{
                        padding: '0.3rem 0.6rem',
                        background: '#fff3cd',
                        color: '#856404',
                        borderRadius: '4px',
                        fontSize: '0.9rem'
                      }}>
                        ยังไม่จัดห้อง
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="price-tag">฿{parseFloat(booking.total_price).toLocaleString()}</div>
                  </td>
                  <td>
                    <span className={`status-badge status-${booking.status}`}>
                      {booking.status === 'pending' && 'รอดำเนินการ'}
                      {booking.status === 'confirmed' && 'ยืนยันแล้ว'}
                      {booking.status === 'cancelled' && 'ยกเลิก'}
                    </span>
                  </td>
                  <td>
                    <div style={{display: 'flex', gap: '0.3rem', flexWrap: 'wrap'}}>
                      <button 
                        onClick={() => openRoomAssignment(booking)}
                        className="btn-sm btn-primary"
                        title="จัดห้อง"
                      >
                        จัดห้องพัก
                      </button>
                      <button 
                        onClick={() => openEditModal(booking)}
                        className="btn-sm btn-warning"
                      >
                        แก้ไข
                      </button>
                      <button 
                        onClick={() => handleDeleteBooking(booking.id)}
                        className="btn-sm btn-danger"
                      >
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filteredBookings.length === 0 && (
        <div style={{textAlign: 'center', padding: '3rem'}}>
          <h3>🔭 ไม่มีการจอง</h3>
          <p style={{color: '#666', marginTop: '1rem'}}>
            {filterStatus === 'all' ? 'ยังไม่มีการจอง' : `ไม่มีการจองที่มีสถานะ "${filterStatus}"`}
          </p>
        </div>
      )}

      {/* Room Assignment Modal */}
      {assigningRoom && (
        <div className="modal-overlay" onClick={() => setAssigningRoom(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{maxWidth: '600px'}}>
            <h2>🛏️ จัดห้องพัก</h2>
            
            <div style={{
              background: '#f8f9fa',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{marginBottom: '1rem', fontSize: '1.1rem'}}>ข้อมูลการจอง #{assigningRoom.id}</h3>
              <div style={{display: 'grid', gap: '0.5rem', fontSize: '0.95rem'}}>
                <p><strong>ที่พัก:</strong> {assigningRoom.hostel_name}</p>
                <p><strong>ผู้จอง:</strong> {assigningRoom.user_name}</p>
                <p><strong>เช็คอิน:</strong> {new Date(assigningRoom.check_in).toLocaleDateString('th-TH')}</p>
                <p><strong>เช็คเอาท์:</strong> {new Date(assigningRoom.check_out).toLocaleDateString('th-TH')}</p>
                <p><strong>ผู้เข้าพัก:</strong> {assigningRoom.guests} คน</p>
              </div>
            </div>

            {loadingRooms ? (
              <div style={{textAlign: 'center', padding: '2rem'}}>
                <div className="loading">กำลังโหลดห้องที่ว่าง...</div>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">เลือกห้อง</label>
                  <select 
                    className="form-control"
                    value={selectedRoom}
                    onChange={(e) => setSelectedRoom(e.target.value)}
                  >
                    <option value="">-- ไม่ระบุห้อง / ยกเลิกการจัดห้อง --</option>
                    {availableRooms.map((room) => (
                      <option 
                        key={room.id} 
                        value={room.id}
                        disabled={!room.is_available_for_booking}
                      >
                        ห้อง {room.room_number} - {room.room_type} 
                        {' '}(รับได้ {room.max_guests} คน) 
                        {' '}฿{parseFloat(room.price_per_night).toLocaleString()}/คืน
                        {!room.is_available_for_booking && ' - ไม่ว่างในช่วงนี้'}
                      </option>
                    ))}
                  </select>
                  <small style={{color: '#666', display: 'block', marginTop: '0.5rem'}}>
                    * แสดงเฉพาะห้องที่ว่างในช่วงเวลาที่จอง
                  </small>
                </div>

                {availableRooms.length === 0 && (
                  <div style={{
                    background: '#fff3cd',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginTop: '1rem',
                    color: '#856404'
                  }}>
                    ⚠️ ไม่มีห้องว่างในช่วงเวลานี้ กรุณาเพิ่มห้องพักหรือเลือกวันอื่น
                  </div>
                )}

                <div style={{display: 'flex', gap: '1rem', marginTop: '1.5rem'}}>
                  <button 
                    onClick={handleAssignRoom} 
                    className="btn-primary" 
                    style={{flex: 1}}
                    disabled={loadingRooms}
                  >
                    {selectedRoom ? 'จัดห้อง' : 'ยกเลิกการจัดห้อง'}
                  </button>
                  <button 
                    onClick={() => setAssigningRoom(null)} 
                    className="btn-secondary"
                    style={{flex: 1}}
                  >
                    ปิด
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editingBooking && (
        <div className="modal-overlay" onClick={() => setEditingBooking(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{maxWidth: '600px'}}>
            <h2>✏️ จัดการการจอง #{editingBooking.id}</h2>
            
            <div style={{
              background: '#f8f9fa',
              padding: '1rem',
              borderRadius: '8px',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{marginBottom: '1rem', fontSize: '1.1rem'}}>รายละเอียดการจอง</h3>
              <div style={{display: 'grid', gap: '0.5rem', fontSize: '0.95rem'}}>
                <p><strong>ที่พัก:</strong> {editingBooking.hostel_name}</p>
                <p><strong>ผู้จอง:</strong> {editingBooking.user_name}</p>
                <p><strong>อีเมล:</strong> {editingBooking.user_email}</p>
                <p><strong>เบอร์:</strong> {editingBooking.user_phone}</p>
                <p><strong>เช็คอิน:</strong> {new Date(editingBooking.check_in).toLocaleDateString('th-TH')}</p>
                <p><strong>เช็คเอาท์:</strong> {new Date(editingBooking.check_out).toLocaleDateString('th-TH')}</p>
                <p><strong>ผู้เข้าพัก:</strong> {editingBooking.guests} คน</p>
                <p><strong>ราคารวม:</strong> ฿{parseFloat(editingBooking.total_price).toLocaleString()}</p>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">สถานะ *</label>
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
              <label className="form-label">หมายเหตุสำหรับผู้จอง</label>
              <textarea
                className="form-control"
                rows="4"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="ระบุข้อความที่ต้องการแจ้งให้ผู้จองทราบ เช่น รายละเอียดเพิ่มเติม คำแนะนำ เหตุผลการยกเลิก เป็นต้น"
              />
            </div>

            <div style={{display: 'flex', gap: '1rem', marginTop: '1.5rem'}}>
              <button onClick={handleUpdateStatus} className="btn-primary" style={{flex: 1}}>
                บันทึกการเปลี่ยนแปลง
              </button>
              <button 
                onClick={() => setEditingBooking(null)} 
                className="btn-secondary"
                style={{flex: 1}}
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OwnerBookingsManagement;