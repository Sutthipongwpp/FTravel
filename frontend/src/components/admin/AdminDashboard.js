import React, { useState, useEffect } from 'react';
import axios from 'axios';

function AdminDashboard({ token }) {
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/dashboard/stats', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data.stats);
      setRecentBookings(response.data.recentBookings);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">ภาพรวมแดชบอร์ด</h1>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card stat-blue">
          <div className="stat-icon">👥</div>
          <div className="stat-info">
            <h3>{stats.totalUsers}</h3>
            <p>ผู้ใช้ทั้งหมด</p>
          </div>
        </div>

        <div className="stat-card stat-green">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>{stats.totalBookings}</h3>
            <p>ยอดจองทั้งหมด</p>
          </div>
        </div>

        <div className="stat-card stat-purple">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>฿{stats.totalRevenue?.toLocaleString() || 0}</h3>
            <p>รายได้รวม</p>
          </div>
        </div>

        <div className="stat-card stat-orange">
          <div className="stat-icon">💬</div>
          <div className="stat-info">
            <h3>{stats.pendingFeedback}</h3>
            <p>Feedback ที่ยังไม่ได้ตอบกลับ</p>
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="admin-section">
        <h2 className="section-title">การจองล่าสุด</h2>
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>ผู้ใช้</th>
                <th>โฮสเทล</th>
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
                      {booking.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;