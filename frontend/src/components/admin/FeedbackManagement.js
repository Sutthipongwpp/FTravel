import React, { useState, useEffect } from 'react';
import axios from 'axios';

function FeedbackManagement({ token }) {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/admin/feedback', {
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
        `http://localhost:5000/api/admin/feedback/${feedbackId}/status`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('อัพเดทสถานะสำเร็จ');
      fetchFeedbacks();
    } catch (error) {
      alert('เกิดข้อผิดพลาด');
    }
  };

  const handleDeleteFeedback = async (feedbackId) => {
    if (!window.confirm('คุณต้องการลบ feedback นี้ใช่หรือไม่?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/admin/feedback/${feedbackId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบ feedback สำเร็จ');
      fetchFeedbacks();
    } catch (error) {
      alert('เกิดข้อผิดพลาด');
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <h1 className="admin-title">การจัดการ Feedback</h1>

      <div className="feedback-grid">
        {feedbacks.map((feedback) => (
          <div key={feedback.id} className="feedback-card">
            <div className="feedback-header">
              <div>
                <h3>{feedback.user_name}</h3>
                <p className="feedback-email">{feedback.user_email}</p>
              </div>
              <span className={`status-badge status-${feedback.status}`}>
                {feedback.status}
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

      {feedbacks.length === 0 && (
        <div style={{textAlign: 'center', padding: '3rem'}}>
          <p>ไม่มี feedback</p>
        </div>
      )}
    </div>
  );
}

export default FeedbackManagement;