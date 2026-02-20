import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Feedback({ token }) {
  const [formData, setFormData] = useState({
    booking_id: '',
    rating: 0,
    comment: ''
  });
  const [myFeedback, setMyFeedback] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMyBookings();
    fetchMyFeedback();
  }, []);

  const fetchMyBookings = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/bookings/my-bookings', {
        headers: { Authorization: `Bearer ${token}` }
      });
      // กรองเฉพาะการจองที่ confirmed เท่านั้น
      const confirmedBookings = response.data.filter(b => b.status === 'confirmed');
      setBookings(confirmedBookings);
      console.log('Confirmed bookings:', confirmedBookings);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setError('ไม่สามารถโหลดรายการจองได้');
    }
  };

  const fetchMyFeedback = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/feedback/my-feedback', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyFeedback(response.data);
      console.log('My feedback:', response.data);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!formData.booking_id) {
      setError('กรุณาเลือกการจอง');
      return;
    }

    if (formData.rating === 0) {
      setError('กรุณาให้คะแนน');
      return;
    }

    if (!formData.comment.trim()) {
      setError('กรุณาเขียนความคิดเห็น');
      return;
    }

    setLoading(true);
    
    try {
      console.log('Sending feedback:', formData);
      
      const response = await axios.post('http://localhost:5000/api/feedback', formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('Feedback response:', response.data);
      alert('ส่ง Feedback สำเร็จ!');
      
      // Reset form
      setFormData({ booking_id: '', rating: 0, comment: '' });
      
      // Refresh data
      fetchMyFeedback();
      fetchMyBookings();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      const errorMessage = error.response?.data?.message || 'เกิดข้อผิดพลาดในการส่ง Feedback';
      setError(errorMessage);
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    return '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
  };

  // กรองการจองที่ยังไม่ได้ให้ feedback
  const availableBookings = bookings.filter(booking => {
    return !myFeedback.some(feedback => feedback.booking_id === booking.id);
  });

  return (
    <div className="feedback-form-container">
      {error && (
        <div style={{
          padding: '1rem',
          marginBottom: '1rem',
          background: '#fee',
          border: '1px solid #fcc',
          borderRadius: '8px',
          color: '#c00'
        }}>
          {error}
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2>ส่ง Feedback</h2>
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">เลือกการจอง (ที่ยืนยันแล้ว)</label>
              <select
                className="form-control"
                value={formData.booking_id}
                onChange={(e) => setFormData({ ...formData, booking_id: e.target.value })}
                required
              >
                <option value="">-- เลือกการจอง --</option>
                {availableBookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>
                    {booking.hostel_name} - {new Date(booking.check_in).toLocaleDateString('th-TH')}
                  </option>
                ))}
              </select>
              {availableBookings.length === 0 && (
                <p style={{color: '#999', fontSize: '0.9rem', marginTop: '0.5rem'}}>
                  ไม่มีการจองที่สามารถให้ feedback ได้ในขณะนี้
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label">ให้คะแนน *</label>
              <div className="rating-input">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`star-btn ${formData.rating >= star ? 'active' : ''}`}
                    onClick={() => setFormData({ ...formData, rating: star })}
                  >
                    {formData.rating >= star ? '⭐' : '☆'}
                  </button>
                ))}
              </div>
              <p style={{fontSize: '0.9rem', color: '#666', marginTop: '0.5rem'}}>
                คะแนนที่เลือก: {formData.rating > 0 ? `${formData.rating} ดาว` : 'ยังไม่ได้เลือก'}
              </p>
            </div>

            <div className="form-group">
              <label className="form-label">ความคิดเห็น *</label>
              <textarea
                className="form-control"
                rows="4"
                value={formData.comment}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                placeholder="แบ่งปันประสบการณ์ของคุณ..."
                required
              />
            </div>

            <button 
              type="submit"
              className="btn-primary" 
              style={{width: '100%'}} 
              disabled={loading || availableBookings.length === 0}
            >
              {loading ? 'กำลังส่g...' : 'ส่ง Feedback'}
            </button>
          </form>
        </div>
      </div>

      {/* My Feedback */}
      {myFeedback.length > 0 && (
        <div style={{marginTop: '2rem'}}>
          <h2 style={{marginBottom: '1rem'}}>Feedback ของฉัน</h2>
          {myFeedback.map((feedback) => (
            <div key={feedback.id} className="card" style={{marginBottom: '1rem'}}>
              <div className="card-body">
                <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                  <div className="feedback-rating">{renderStars(feedback.rating)}</div>
                  <span className={`status-badge status-${feedback.status}`}>
                    {feedback.status === 'pending' && 'รอดำเนินการ'}
                    {feedback.status === 'reviewed' && 'ตรวจสอบแล้ว'}
                    {feedback.status === 'resolved' && 'แก้ไขแล้ว'}
                  </span>
                </div>
                {feedback.hostel_name && (
                  <p style={{color: '#667eea', fontWeight: 'bold', marginBottom: '0.5rem'}}>
                    🏨 {feedback.hostel_name}
                  </p>
                )}
                <p style={{marginBottom: '0.5rem'}}>{feedback.comment}</p>
                <p style={{color: '#999', fontSize: '0.85rem'}}>
                  {new Date(feedback.created_at).toLocaleString('th-TH')}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <style jsx>{`
        .rating-input {
          display: flex;
          gap: 0.5rem;
          margin-top: 0.5rem;
        }

        .star-btn {
          font-size: 2rem;
          background: none;
          border: none;
          cursor: pointer;
          transition: transform 0.2s;
          padding: 0.25rem;
        }

        .star-btn:hover {
          transform: scale(1.2);
        }

        .star-btn.active {
          color: #ffc107;
        }
      `}</style>
    </div>
  );
}

export default Feedback;