import React, { useState, useEffect } from 'react';
import axios from 'axios';

function MyBookings({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my-bookings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookings(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId, status) => {
    if (status === 'confirmed') {
      alert('ไม่สามารถยกเลิกการจองที่ได้รับการยืนยันแล้ว กรุณาติดต่อผู้ดูแล');
      return;
    }

    if (status === 'cancelled') {
      alert('การจองนี้ถูกยกเลิกแล้ว');
      return;
    }

    if (!window.confirm('คุณต้องการยกเลิกการจองนี้ใช่หรือไม่?')) return;

    try {
      await axios.patch(
        `http://localhost:5000/api/bookings/${bookingId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('ยกเลิกการจองสำเร็จ');
      fetchBookings();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาดในการยกเลิก');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      confirmed: <span className="badge badge-success">ยืนยันแล้ว</span>,
      pending: <span className="badge badge-warning">รอดำเนินการ</span>,
      cancelled: <span className="badge badge-danger">ยกเลิกแล้ว</span>
    };
    return badges[status] || status;
  };

  const getStatusText = (status) => {
    const texts = {
      confirmed: 'การจองได้รับการยืนยันแล้ว',
      pending: 'รอผู้ดูแลยืนยันการจอง',
      cancelled: 'การจองถูกยกเลิก'
    };
    return texts[status] || status;
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  if (bookings.length === 0) {
    return (
      <div style={{textAlign: 'center', padding: '3rem'}}>
        <h2>📅 ไม่มีประวัติการจอง</h2>
        <p style={{color: '#666', marginTop: '1rem'}}>คุณยังไม่มีการจองที่พัก</p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{marginBottom: '2rem'}}>📅 ประวัติการจอง</h1>
      
      <div style={{display: 'flex', flexDirection: 'column', gap: '1.5rem'}}>
        {bookings.map((booking) => {
          const checkIn = new Date(booking.check_in);
          const checkOut = new Date(booking.check_out);
          const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
          const adults = booking.adults || booking.guests;
          const children = booking.children || 0;
          const roomsBooked = booking.rooms_booked || 1;

          return (
            <div key={booking.id} className="card">
              <div className="card-body">
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem'}}>
                  <div>
                    <h3 style={{marginBottom: '0.5rem'}}>{booking.hostel_name}</h3>
                    <p style={{color: '#666'}}>📍 {booking.location}</p>
                  </div>
                  {getStatusBadge(booking.status)}
                </div>

                {/* แสดงข้อความสถานะ */}
                <div style={{
                  background: booking.status === 'pending' ? '#fff3cd' : 
                             booking.status === 'confirmed' ? '#d4edda' : '#f8d7da',
                  padding: '0.8rem',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                  fontSize: '0.9rem',
                  color: booking.status === 'pending' ? '#856404' :
                         booking.status === 'confirmed' ? '#155724' : '#721c24'
                }}>
                  {getStatusText(booking.status)}
                  {booking.admin_note && (
                    <p style={{marginTop: '0.5rem', fontWeight: 'bold'}}>
                      หมายเหตุจากผู้ดูแล: {booking.admin_note}
                    </p>
                  )}
                </div>

                {/* ข้อมูลการจอง */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '1rem',
                  marginBottom: '1rem'
                }}>
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem'}}>เช็คอิน</p>
                    <p style={{fontWeight: 'bold'}}>📅 {checkIn.toLocaleDateString('th-TH')}</p>
                  </div>
                  
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem'}}>เช็คเอาท์</p>
                    <p style={{fontWeight: 'bold'}}>📅 {checkOut.toLocaleDateString('th-TH')}</p>
                  </div>
                  
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem'}}>คืน</p>
                    <p style={{fontWeight: 'bold'}}>🌙 {nights} คืน</p>
                  </div>
                  
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem'}}>ผู้เข้าพัก</p>
                    <p style={{fontWeight: 'bold'}}>
                      👨‍👩‍👧 {adults} ผู้ใหญ่
                      {children > 0 && (
                        <span>, 👶 {children} เด็ก</span>
                      )}
                    </p>
                  </div>
                  
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem'}}>จำนวนห้อง</p>
                    <p style={{fontWeight: 'bold'}}>🏠 {roomsBooked} ห้อง</p>
                  </div>
                </div>

                {/* แสดงรายละเอียดการคำนวณราคา (ถ้ามีข้อมูล) */}
                {(booking.adult_price || booking.child_price) && (
                  <div style={{
                    background: '#f8f9fa',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem'
                  }}>
                    <h4 style={{marginBottom: '0.5rem', fontSize: '1rem'}}>รายละเอียดราคา</h4>
                    <div style={{fontSize: '0.9rem', color: '#666'}}>
                      {adults > 0 && booking.adult_price && (
                        <p style={{marginBottom: '0.3rem'}}>
                          • ผู้ใหญ่: {adults} คน × ฿{booking.adult_price.toLocaleString()} × {nights} คืน × {roomsBooked} ห้อง
                          = ฿{(booking.adult_price * adults * nights * roomsBooked).toLocaleString()}
                        </p>
                      )}
                      {children > 0 && booking.child_price && (
                        <p style={{marginBottom: '0'}}>
                          • เด็ก: {children} คน × ฿{booking.child_price.toLocaleString()} × {nights} คืน × {roomsBooked} ห้อง
                          = ฿{(booking.child_price * children * nights * roomsBooked).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* แสดงราคารวมและปุ่มจัดการ */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: '1rem',
                  borderTop: '1px solid #dee2e6'
                }}>
                  <div>
                    <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>ราคารวม</p>
                    <div className="price-tag">฿{parseFloat(booking.total_price).toLocaleString()}</div>
                  </div>
                  
                  {booking.status === 'pending' && (
                    <button 
                      onClick={() => handleCancelBooking(booking.id, booking.status)}
                      className="btn-danger"
                    >
                      ยกเลิกการจอง
                    </button>
                  )}
                  
                  {booking.status === 'confirmed' && (
                    <span style={{color: '#666', fontSize: '0.9rem'}}>
                      ติดต่อผู้ดูแลเพื่อยกเลิก
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MyBookings;