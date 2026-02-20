import React, { useState, useEffect } from 'react';
import axios from 'axios';

function OwnerDashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentFeedbacks, setRecentFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, bookingsRes, feedbackRes] = await Promise.all([
        axios.get('http://localhost:5000/api/owner/stats', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/owner/bookings', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('http://localhost:5000/api/owner/feedback', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setStats(statsRes.data);
      setRecentBookings(bookingsRes.data.slice(0, 10)); // แสดง 10 รายการล่าสุด
      setRecentFeedbacks(feedbackRes.data.slice(0, 5));
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">ภาพรวมแดชบอร์ดเจ้าของที่พัก</h1>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-blue">
          <div className="stat-icon">🏨</div>
          <div className="stat-info">
            <h3>{stats?.totalHostels || 0}</h3>
            <p>ที่พักทั้งหมด</p>
          </div>
        </div>

        <div className="stat-card stat-green">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>{stats?.totalBookings || 0}</h3>
            <p>การจองทั้งหมด</p>
          </div>
        </div>

        <div className="stat-card stat-purple">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>฿{stats?.totalRevenue?.toLocaleString() || 0}</h3>
            <p>รายได้รวม</p>
          </div>
        </div>

        <div className="stat-card stat-orange">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <h3>{stats?.pendingBookings || 0}</h3>
            <p>รอดำเนินการ</p>
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
        
        {/* Recent Bookings */}
        <div className="admin-section">
          <h2 className="section-title">การจองล่าสุด</h2>
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>ผู้ใช้</th>
                  <th>ที่พัก</th>
                  <th>เช็คอิน</th>
                  <th>เช็คเอาท์</th>
                  <th>ราคา</th>
                  <th>สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>
                    <td>{booking.user_name}</td>
                    <td>{booking.hostel_name}</td>
                    <td>{new Date(booking.check_in).toLocaleDateString('th-TH')}</td>
                    <td>{new Date(booking.check_out).toLocaleDateString('th-TH')}</td>
                    <td>฿{parseFloat(booking.total_price).toLocaleString()}</td>
                    <td>
                      <span className={`status-badge status-${booking.status}`}>
                        {booking.status === 'pending' && 'รอดำเนินการ'}
                        {booking.status === 'confirmed' && 'ยืนยันแล้ว'}
                        {booking.status === 'cancelled' && 'ยกเลิก'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {recentBookings.length === 0 && (
            <div className="empty-state">
              <p>ยังไม่มีการจอง</p>
            </div>
          )}
        </div>

        {/* Recent Feedbacks */}
        <div className="admin-section">
          <h2 className="section-title">รีวิวล่าสุด</h2>
          {recentFeedbacks.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {recentFeedbacks.map((feedback) => (
                <div 
                  key={feedback.id}
                  style={{
                    padding: '1rem',
                    background: '#f8f9fa',
                    borderRadius: '8px',
                    borderLeft: `4px solid ${
                      feedback.rating >= 4 ? '#28a745' : 
                      feedback.rating >= 3 ? '#ffc107' : '#dc3545'
                    }`
                  }}
                >
                  <div style={{ marginBottom: '0.5rem' }}>
                    <div className="feedback-rating" style={{ fontSize: '1rem', marginBottom: '0.3rem' }}>
                      {renderStars(feedback.rating)}
                    </div>
                    <strong style={{ fontSize: '0.9rem' }}>{feedback.user_name}</strong>
                  </div>
                  {feedback.hostel_name && (
                    <p style={{ color: '#667eea', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                      🏨 {feedback.hostel_name}
                    </p>
                  )}
                  <p style={{ 
                    color: '#555', 
                    fontSize: '0.9rem', 
                    margin: '0.5rem 0',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {feedback.comment}
                  </p>
                  <p style={{ color: '#999', fontSize: '0.8rem', margin: 0 }}>
                    {new Date(feedback.created_at).toLocaleDateString('th-TH')}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>ยังไม่มีรีวิว</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default OwnerDashboard;