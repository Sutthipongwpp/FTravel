import React, { useState, useEffect } from 'react';
import axios from 'axios';

function OwnerFeedbackManagement({ token }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/owner/feedback', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFeedbacks(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (feedbackId, newStatus) => {
    try {
      await axios.patch(
        `http://localhost:5000/api/owner/feedback/${feedbackId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('อัพเดทสถานะสำเร็จ');
      fetchFeedbacks();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const handleDeleteFeedback = async (feedbackId) => {
    if (!window.confirm('คุณต้องการลบ feedback นี้ใช่หรือไม่?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/owner/feedback/${feedbackId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบ feedback สำเร็จ');
      fetchFeedbacks();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  const getFilteredFeedbacks = () => {
    if (filterStatus === 'all') return feedbacks;
    return feedbacks.filter(f => f.status === filterStatus);
  };

  const filteredFeedbacks = getFilteredFeedbacks();

  const stats = {
    total: feedbacks.length,
    pending: feedbacks.filter(f => f.status === 'pending').length,
    reviewed: feedbacks.filter(f => f.status === 'reviewed').length,
    resolved: feedbacks.filter(f => f.status === 'resolved').length,
    avgRating: feedbacks.length > 0 
      ? (feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length).toFixed(1)
      : 0
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">การจัดการ Feedback</h1>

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
            <h3>{stats.reviewed}</h3>
            <p>ตรวจสอบแล้ว</p>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <h3>{stats.avgRating}</h3>
            <p>คะแนนเฉลี่ย</p>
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
          <option value="reviewed">ตรวจสอบแล้ว</option>
          <option value="resolved">แก้ไขแล้ว</option>
        </select>
      </div>

      {/* Feedback Grid */}
      <div className="feedback-grid">
        {filteredFeedbacks.map((feedback) => (
          <div key={feedback.id} className="feedback-card">
            <div className="feedback-header">
              <div>
                <h3>{feedback.user_name}</h3>
                <p className="feedback-email">{feedback.user_email}</p>
              </div>
              <span className={`status-badge status-${feedback.status}`}>
                {feedback.status === 'pending' && 'รอดำเนินการ'}
                {feedback.status === 'reviewed' && 'ตรวจสอบแล้ว'}
                {feedback.status === 'resolved' && 'แก้ไขแล้ว'}
              </span>
            </div>

            <div className="feedback-rating">
              {renderStars(feedback.rating)}
            </div>

            {feedback.hostel_name && (
              <p className="feedback-hostel">🏨 {feedback.hostel_name}</p>
            )}

            <p className="feedback-comment">{feedback.comment}</p>

            <p className="feedback-date">
              📅 {new Date(feedback.created_at).toLocaleString('th-TH')}
            </p>

            <div className="feedback-actions">
              <select
                className="status-select"
                value={feedback.status}
                onChange={(e) => handleUpdateStatus(feedback.id, e.target.value)}
              >
                <option value="pending">รอดำเนินการ</option>
                <option value="reviewed">ตรวจสอบแล้ว</option>
                <option value="resolved">แก้ไขแล้ว</option>
              </select>
              <button 
                onClick={() => handleDeleteFeedback(feedback.id)}
                className="btn-sm btn-danger"
              >
                ลบ
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredFeedbacks.length === 0 && (
        <div style={{textAlign: 'center', padding: '3rem'}}>
          <h3>🔭 ไม่มี feedback</h3>
          <p style={{color: '#666', marginTop: '1rem'}}>
            {filterStatus === 'all' ? 'ยังไม่มี feedback' : `ไม่มี feedback ที่มีสถานะ "${filterStatus}"`}
          </p>
        </div>
      )}
    </div>
  );
}

export default OwnerFeedbackManagement;