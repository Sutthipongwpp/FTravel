import React, { useState, useEffect } from 'react';
import axios from 'axios';

function OwnerGuestsManagement({ token }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterHostel, setFilterHostel] = useState('all');
  const [hostels, setHostels] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // ดึงการจอง
      const bookingsResponse = await axios.get('http://localhost:5000/api/owner/bookings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBookings(bookingsResponse.data);

      // ดึงที่พัก
      const hostelsResponse = await axios.get('http://localhost:5000/api/owner/hostels', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHostels(hostelsResponse.data);

      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  // กรองข้อมูล
  const getFilteredGuests = () => {
    let filtered = bookings;

    // กรองตามที่พัก
    if (filterHostel !== 'all') {
      filtered = filtered.filter(b => b.hostel_id === parseInt(filterHostel));
    }

    // ค้นหาตามชื่อหรืออีเมล
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(b => 
        b.user_name.toLowerCase().includes(term) ||
        b.user_email.toLowerCase().includes(term) ||
        b.user_phone.includes(term)
      );
    }

    return filtered;
  };

  const filteredGuests = getFilteredGuests();

  // สร้างรายการผู้เข้าพักที่ไม่ซ้ำ
  const uniqueGuests = [];
  const guestMap = new Map();

  filteredGuests.forEach(booking => {
    const key = booking.user_email;
    if (!guestMap.has(key)) {
      guestMap.set(key, {
        name: booking.user_name,
        email: booking.user_email,
        phone: booking.user_phone,
        totalBookings: 1,
        totalSpent: parseFloat(booking.total_price),
        lastBooking: booking.check_in,
        bookings: [booking]
      });
    } else {
      const guest = guestMap.get(key);
      guest.totalBookings += 1;
      guest.totalSpent += parseFloat(booking.total_price);
      guest.bookings.push(booking);
      if (new Date(booking.check_in) > new Date(guest.lastBooking)) {
        guest.lastBooking = booking.check_in;
      }
    }
  });

  guestMap.forEach(guest => uniqueGuests.push(guest));

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">รายชื่อผู้เข้าพัก</h1>

      {/* สถิติ */}
      <div className="stats-grid" style={{marginBottom: '2rem'}}>
        <div className="stat-card stat-blue">
          <div className="stat-icon">👤</div>
          <div className="stat-info">
            <h3>{uniqueGuests.length}</h3>
            <p>ผู้เข้าพักทั้งหมด</p>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>{filteredGuests.length}</h3>
            <p>การจองทั้งหมด</p>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>฿{filteredGuests.reduce((sum, b) => sum + parseFloat(b.total_price), 0).toLocaleString()}</h3>
            <p>รายได้รวม</p>
          </div>
        </div>
      </div>

      {/* ค้นหาและกรอง */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="form-group" style={{marginBottom: 0}}>
          <label className="form-label">ค้นหา</label>
          <input
            type="text"
            className="form-control"
            placeholder="ชื่อ, อีเมล, หรือเบอร์โทร"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="form-group" style={{marginBottom: 0}}>
          <label className="form-label">กรองตามที่พัก</label>
          <select 
            className="form-control"
            value={filterHostel}
            onChange={(e) => setFilterHostel(e.target.value)}
          >
            <option value="all">ทั้งหมด</option>
            {hostels.map(hostel => (
              <option key={hostel.id} value={hostel.id}>
                {hostel.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* รายการผู้เข้าพัก */}
      {uniqueGuests.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
          gap: '1.5rem'
        }}>
          {uniqueGuests.map((guest, index) => (
            <div key={index} className="card">
              <div className="card-body">
                <div style={{marginBottom: '1rem'}}>
                  <h3 style={{marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                    👤 {guest.name}
                  </h3>
                  <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>
                    {guest.email}
                  </p>
                  <p style={{color: '#666', fontSize: '0.9rem'}}>
                    {guest.phone}
                  </p>
                </div>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '1rem',
                  padding: '1rem',
                  background: '#f8f9fa',
                  borderRadius: '8px',
                  marginBottom: '1rem'
                }}>
                  <div style={{textAlign: 'center'}}>
                    <p style={{color: '#666', fontSize: '0.85rem', marginBottom: '0.3rem'}}>จองทั้งหมด</p>
                    <p style={{fontWeight: 'bold', fontSize: '1.2rem', color: '#007bff'}}>
                      {guest.totalBookings}
                    </p>
                  </div>
                  <div style={{textAlign: 'center'}}>
                    <p style={{color: '#666', fontSize: '0.85rem', marginBottom: '0.3rem'}}>ยอดรวม</p>
                    <p style={{fontWeight: 'bold', fontSize: '1.2rem', color: '#28a745'}}>
                      ฿{guest.totalSpent.toLocaleString()}
                    </p>
                  </div>
                  <div style={{textAlign: 'center'}}>
                    <p style={{color: '#666', fontSize: '0.85rem', marginBottom: '0.3rem'}}>ล่าสุด</p>
                    <p style={{fontWeight: 'bold', fontSize: '0.9rem'}}>
                      {new Date(guest.lastBooking).toLocaleDateString('th-TH', {day: 'numeric', month: 'short'})}
                    </p>
                  </div>
                </div>

                {/* รายการจอง */}
                <details>
                  <summary style={{
                    cursor: 'pointer',
                    padding: '0.5rem',
                    background: '#e9ecef',
                    borderRadius: '8px',
                    fontWeight: 'bold',
                    userSelect: 'none'
                  }}>
                    ดูประวัติการจอง ({guest.totalBookings})
                  </summary>
                  <div style={{marginTop: '1rem'}}>
                    {guest.bookings.map(booking => (
                      <div 
                        key={booking.id}
                        style={{
                          padding: '0.8rem',
                          background: '#f8f9fa',
                          borderRadius: '8px',
                          marginBottom: '0.5rem',
                          fontSize: '0.9rem'
                        }}
                      >
                        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                          <strong>{booking.hostel_name}</strong>
                          <span className={`status-badge status-${booking.status}`}>
                            {booking.status === 'pending' && 'รอดำเนินการ'}
                            {booking.status === 'confirmed' && 'ยืนยันแล้ว'}
                            {booking.status === 'cancelled' && 'ยกเลิก'}
                          </span>
                        </div>
                        <p style={{color: '#666', marginBottom: '0.3rem'}}>
                          📅 {new Date(booking.check_in).toLocaleDateString('th-TH')} - {new Date(booking.check_out).toLocaleDateString('th-TH')}
                        </p>
                        <p style={{color: '#666', marginBottom: '0.3rem'}}>
                          👥 {booking.guests} คน
                        </p>
                        <p style={{fontWeight: 'bold', color: '#28a745'}}>
                          ฿{parseFloat(booking.total_price).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </details>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{textAlign: 'center', padding: '3rem'}}>
          <h3>📭 ไม่พบข้อมูลผู้เข้าพัก</h3>
          <p style={{color: '#666', marginTop: '1rem'}}>
            {searchTerm || filterHostel !== 'all' 
              ? 'ลองเปลี่ยนเงื่อนไขการค้นหา' 
              : 'ยังไม่มีผู้เข้าพัก'}
          </p>
        </div>
      )}
    </div>
  );
}

export default OwnerGuestsManagement;