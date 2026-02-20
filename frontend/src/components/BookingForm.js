import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

function BookingForm({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [hostel, setHostel] = useState(null);
  const [formData, setFormData] = useState({
    check_in: '',
    check_out: '',
    adults: 1,
    children: 0,
    rooms_booked: 1
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [availableRooms, setAvailableRooms] = useState(null);

  useEffect(() => {
    fetchHostel();
  }, [id]);

  useEffect(() => {
    if (formData.check_in && formData.check_out) {
      checkAvailability();
    }
  }, [formData.check_in, formData.check_out]);

  const fetchHostel = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/hostels/${id}`);
      setHostel(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setError('ไม่พบข้อมูลที่พัก');
      setLoading(false);
    }
  };

  const checkAvailability = async () => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/hostels/${id}/availability`,
        {
          params: {
            check_in: formData.check_in,
            check_out: formData.check_out
          }
        }
      );
      setAvailableRooms(response.data.available_rooms);
    } catch (error) {
      console.error('Error checking availability:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const calculateTotalPrice = () => {
    if (!formData.check_in || !formData.check_out || !hostel) return 0;
    
    const checkIn = new Date(formData.check_in);
    const checkOut = new Date(formData.check_out);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    
    if (nights <= 0) return 0;

    // คำนวนราคาตามจำนวนผู้ใหญ่และเด็ก
    const adultPrice = (hostel.adult_price || hostel.price) * formData.adults;
    const childPrice = (hostel.child_price || hostel.price * 0.7) * formData.children;
    const pricePerNight = (adultPrice + childPrice) * formData.rooms_booked;
    
    return nights * pricePerNight;
  };

  const calculateNights = () => {
    if (!formData.check_in || !formData.check_out) return 0;
    const checkIn = new Date(formData.check_in);
    const checkOut = new Date(formData.check_out);
    return Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  };

  const getTotalGuests = () => {
    return parseInt(formData.adults) + parseInt(formData.children);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const totalPrice = calculateTotalPrice();
    const nights = calculateNights();
    const totalGuests = getTotalGuests();
    
    // Validation
    if (nights <= 0) {
      setError('กรุณาเลือกวันที่เช็คอินและเช็คเอาท์ให้ถูกต้อง');
      return;
    }

    if (totalGuests === 0) {
      setError('กรุณาระบุจำนวนผู้เข้าพักอย่างน้อย 1 คน');
      return;
    }

    if (formData.rooms_booked < 1) {
      setError('กรุณาเลือกจำนวนห้องอย่างน้อย 1 ห้อง');
      return;
    }

    // ตรวจสอบจำนวนผู้เข้าพักต่อห้อง
    const maxGuestsAllowed = (hostel.max_guests_per_room || 2) * formData.rooms_booked;
    if (totalGuests > maxGuestsAllowed) {
      setError(`จำนวนผู้เข้าพักเกินกำหนด (สูงสุด ${maxGuestsAllowed} คนสำหรับ ${formData.rooms_booked} ห้อง)`);
      return;
    }

    // ตรวจสอบห้องว่าง
    if (availableRooms !== null && formData.rooms_booked > availableRooms) {
      setError(`มีห้องว่างเพียง ${availableRooms} ห้องในช่วงวันที่ที่เลือก`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        'http://localhost:5000/api/bookings',
        {
          hostel_id: id,
          check_in: formData.check_in,
          check_out: formData.check_out,
          adults: formData.adults,
          children: formData.children,
          rooms_booked: formData.rooms_booked,
          guests: totalGuests,
          total_price: totalPrice
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      alert(response.data.message || 'จองสำเร็จ!');
      navigate('/my-bookings');
    } catch (error) {
      setError(error.response?.data?.message || 'เกิดข้อผิดพลาดในการจอง');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;
  if (error && !hostel) return <div className="alert alert-error">{error}</div>;

  const totalPrice = calculateTotalPrice();
  const nights = calculateNights();
  const totalGuests = getTotalGuests();
  const maxGuestsAllowed = (hostel.max_guests_per_room || 2) * formData.rooms_booked;

  return (
    <div style={{maxWidth: '800px', margin: '2rem auto'}}>
      <div className="card">
        <div className="card-header">
          <h2>📝 จองที่พัก</h2>
        </div>
        <div className="card-body">
          {hostel && (
            <div style={{padding: '1.5rem', background: '#f8f9fa', borderRadius: '8px', marginBottom: '1.5rem'}}>
              <h3 style={{marginBottom: '0.5rem'}}>{hostel.name}</h3>
              <p style={{color: '#666'}}>📍 {hostel.location}</p>
              
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem'}}>
                <div>
                  <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>ประเภทห้อง</p>
                  <p style={{fontWeight: 'bold'}}>{hostel.room_type || 'Standard Room'}</p>
                </div>
                
                <div>
                  <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>ราคาผู้ใหญ่</p>
                  <div className="price-tag" style={{display: 'inline-block'}}>
                    ฿{(hostel.adult_price || hostel.price).toLocaleString()}
                    <span style={{fontSize: '0.9rem', color: '#ffffff'}}>/คน/คืน</span>
                  </div>
                </div>
                
                <div>
                  <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>ราคาเด็ก</p>
                  <div className="price-tag" style={{display: 'inline-block'}}>
                    ฿{(hostel.child_price || hostel.price * 0.7).toLocaleString()}
                    <span style={{fontSize: '0.9rem', color: '#ffffff'}}>/คน/คืน</span>
                  </div>
                </div>
                
                <div>
                  <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '0.3rem'}}>ผู้เข้าพักสูงสุด/ห้อง</p>
                  <p style={{fontWeight: 'bold'}}>👥 {hostel.max_guests_per_room || 2} คน</p>
                </div>
              </div>
            </div>
          )}

          {error && <div className="alert alert-error" style={{marginBottom: '1rem'}}>{error}</div>}

          {/* แสดงข้อความแจ้งเตือน */}
          <div className="booking-notice">
            <div style={{
              background: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '8px',
              padding: '1rem',
              marginBottom: '1.5rem'
            }}>
              <p style={{margin: 0, color: '#856404'}}>
                ⚠️ <strong>หมายเหตุ:</strong> การจองจะอยู่ในสถานะ "รอดำเนินการ" 
                จนกว่าผู้ดูแลจะยืนยันการจอง
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem'}}>
              <div className="form-group">
                <label className="form-label">วันเช็คอิน</label>
                <input
                  type="date"
                  name="check_in"
                  className="form-control"
                  value={formData.check_in}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">วันเช็คเอาท์</label>
                <input
                  type="date"
                  name="check_out"
                  className="form-control"
                  value={formData.check_out}
                  onChange={handleChange}
                  min={formData.check_in || new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginTop: '1rem'}}>
              <div className="form-group">
                <label className="form-label">จำนวนผู้ใหญ่ 👨‍👩‍👧</label>
                <input
                  type="number"
                  name="adults"
                  className="form-control"
                  value={formData.adults}
                  onChange={handleChange}
                  min="0"
                  max="20"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">จำนวนเด็ก 👶</label>
                <input
                  type="number"
                  name="children"
                  className="form-control"
                  value={formData.children}
                  onChange={handleChange}
                  min="0"
                  max="20"
                />
              </div>

              <div className="form-group">
                <label className="form-label">จำนวนห้อง 🏠</label>
                <input
                  type="number"
                  name="rooms_booked"
                  className="form-control"
                  value={formData.rooms_booked}
                  onChange={handleChange}
                  min="1"
                  max={availableRooms || hostel?.total_rooms || 10}
                  required
                />
                {availableRooms !== null && (
                  <small style={{color: availableRooms > 0 ? '#28a745' : '#dc3545'}}>
                    ห้องว่าง: {availableRooms} ห้อง
                  </small>
                )}
              </div>
            </div>

            {/* แสดงข้อมูลสรุป */}
            {nights > 0 && totalGuests > 0 && (
              <div style={{
                padding: '1.5rem', 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                borderRadius: '12px', 
                marginTop: '1.5rem',
                color: 'white'
              }}>
                <h3 style={{marginBottom: '1rem', color: 'white'}}>สรุปการจอง</h3>
                
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem'}}>
                  <div>
                    <p style={{marginBottom: '0.3rem', opacity: 0.9}}>จำนวนคืน</p>
                    <p style={{fontSize: '1.3rem', fontWeight: 'bold'}}>🌙 {nights} คืน</p>
                  </div>
                  
                  <div>
                    <p style={{marginBottom: '0.3rem', opacity: 0.9}}>ผู้เข้าพัก</p>
                    <p style={{fontSize: '1.3rem', fontWeight: 'bold'}}>
                      👥 {formData.adults} ผู้ใหญ่
                      {formData.children > 0 && `, ${formData.children} เด็ก`}
                    </p>
                  </div>
                  
                  <div>
                    <p style={{marginBottom: '0.3rem', opacity: 0.9}}>จำนวนห้อง</p>
                    <p style={{fontSize: '1.3rem', fontWeight: 'bold'}}>🏠 {formData.rooms_booked} ห้อง</p>
                  </div>
                </div>

                {totalGuests > maxGuestsAllowed && (
                  <div style={{
                    background: 'rgba(220, 53, 69, 0.2)',
                    padding: '0.8rem',
                    borderRadius: '6px',
                    marginTop: '1rem',
                    border: '1px solid rgba(220, 53, 69, 0.5)'
                  }}>
                    <p style={{margin: 0}}>
                      ⚠️ จำนวนผู้เข้าพักเกินกำหนด! สูงสุด {maxGuestsAllowed} คนสำหรับ {formData.rooms_booked} ห้อง
                    </p>
                  </div>
                )}

                <div style={{
                  borderTop: '2px solid rgba(255,255,255,0.3)',
                  marginTop: '1.5rem',
                  paddingTop: '1.5rem'
                }}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div>
                      <p style={{marginBottom: '0.5rem', opacity: 0.9}}>ราคารวมทั้งหมด</p>
                      <p style={{fontSize: '2rem', fontWeight: 'bold', margin: 0}}>
                        ฿{totalPrice.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  
                  {/* แสดงรายละเอียดการคำนวน */}
                  <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                  }}>
                    <p style={{marginBottom: '0.5rem'}}>
                      • ผู้ใหญ่: {formData.adults} คน × ฿{(hostel.adult_price || hostel.price).toLocaleString()} × {nights} คืน × {formData.rooms_booked} ห้อง
                      = ฿{((hostel.adult_price || hostel.price) * formData.adults * nights * formData.rooms_booked).toLocaleString()}
                    </p>
                    {formData.children > 0 && (
                      <p style={{marginBottom: '0'}}>
                        • เด็ก: {formData.children} คน × ฿{(hostel.child_price || hostel.price * 0.7).toLocaleString()} × {nights} คืน × {formData.rooms_booked} ห้อง
                        = ฿{((hostel.child_price || hostel.price * 0.7) * formData.children * nights * formData.rooms_booked).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <button 
              type="submit"
              className="btn-primary" 
              style={{width: '100%', marginTop: '1.5rem'}}
              disabled={submitting || totalGuests > maxGuestsAllowed || (availableRooms !== null && formData.rooms_booked > availableRooms)}
            >
              {submitting ? 'กำลังดำเนินการ...' : 'ยืนยันการจอง'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default BookingForm;