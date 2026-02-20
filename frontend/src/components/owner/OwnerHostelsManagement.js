import React, { useState, useEffect } from 'react';
import axios from 'axios';

function OwnerHostelsManagement({ token }) {
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingHostel, setEditingHostel] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedHostelRooms, setSelectedHostelRooms] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    fetchHostels();
  }, []);

  const fetchHostels = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/owner/hostels', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHostels(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  const fetchRooms = async (hostelId) => {
    setLoadingRooms(true);
    try {
      const response = await axios.get(`http://localhost:5000/api/owner/hostels/${hostelId}/rooms`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRooms(response.data);
      setLoadingRooms(false);
    } catch (error) {
      console.error('Error:', error);
      alert('เกิดข้อผิดพลาดในการโหลดข้อมูลห้องพัก');
      setLoadingRooms(false);
    }
  };

  const handleViewRooms = async (hostel) => {
    setSelectedHostelRooms(hostel);
    await fetchRooms(hostel.id);
  };

  const handleDeleteHostel = async (hostelId) => {
    if (!window.confirm('คุณต้องการลบที่พักนี้ใช่หรือไม่?')) return;

    try {
      await axios.delete(`http://localhost:5000/api/owner/hostels/${hostelId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('ลบที่พักสำเร็จ');
      fetchHostels();
    } catch (error) {
      alert(error.response?.data?.message || 'เกิดข้อผิดพลาด');
    }
  };

  const renderStars = (rating) => {
    const numRating = parseFloat(rating) || 0;
    const fullStars = Math.floor(numRating);
    const hasHalfStar = numRating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return (
      <>
        {'⭐'.repeat(fullStars)}
        {hasHalfStar && '⭐'}
        {'☆'.repeat(emptyStars)}
      </>
    );
  };

  const getRatingColor = (rating) => {
    const numRating = parseFloat(rating) || 0;
    if (numRating >= 4.5) return '#28a745';
    if (numRating >= 4.0) return '#5cb85c';
    if (numRating >= 3.5) return '#ffc107';
    if (numRating >= 3.0) return '#ff9800';
    return '#dc3545';
  };

  const getRoomTypeColor = (roomType) => {
    const colors = {
      'Standard Room': '#6c757d',
      'Deluxe Room': '#007bff',
      'Suite Room': '#9b59b6',
      'Family Room': '#e74c3c',
      'Superior Room': '#f39c12',
      'Villa': '#16a085',
      'Cozy Room': '#3498db'
    };
    return colors[roomType] || '#6c757d';
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div className="admin-container">
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem'}}>
        <h1 className="admin-title">จัดการที่พัก</h1>
      </div>

      {/* สถิติรวม */}
      <div className="stats-grid" style={{marginBottom: '2rem'}}>
        <div className="stat-card stat-blue">
          <div className="stat-icon">🏨</div>
          <div className="stat-info">
            <h3>{hostels.length}</h3>
            <p>ที่พักทั้งหมด</p>
          </div>
        </div>
        <div className="stat-card stat-green">
          <div className="stat-icon">🛏️</div>
          <div className="stat-info">
            <h3>{hostels.reduce((sum, h) => sum + (h.total_rooms || 0), 0)}</h3>
            <p>ห้องทั้งหมด</p>
          </div>
        </div>
        <div className="stat-card stat-success">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <h3>{hostels.reduce((sum, h) => sum + (h.available_rooms || 0), 0)}</h3>
            <p>ห้องว่าง</p>
          </div>
        </div>
        <div className="stat-card stat-purple">
          <div className="stat-icon">⭐</div>
          <div className="stat-info">
            <h3>
              {hostels.length > 0 
                ? (hostels.reduce((sum, h) => sum + (parseFloat(h.average_rating) || 0), 0) / hostels.length).toFixed(1)
                : '0.0'
              }
            </h3>
            <p>คะแนนเฉลี่ยรวม</p>
          </div>
        </div>
      </div>

      {/* รายการที่พัก */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
        gap: '1.5rem'
      }}>
        {hostels.map((hostel) => (
          <div key={hostel.id} className="card" style={{overflow: 'hidden'}}>
            {/* รูปภาพ */}
            <div style={{position: 'relative', width: '100%', height: '200px'}}>
              <img 
                src={hostel.image_url} 
                alt={hostel.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
              
              {/* Rating Badge */}
              {hostel.total_reviews > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  background: getRatingColor(hostel.average_rating),
                  color: 'white',
                  padding: '0.5rem 0.75rem',
                  borderRadius: '8px',
                  fontWeight: 'bold',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  textAlign: 'center'
                }}>
                  <div style={{fontSize: '1.2rem'}}>{parseFloat(hostel.average_rating || 0).toFixed(1)}</div>
                  <div style={{fontSize: '0.7rem'}}>{renderStars(hostel.average_rating)}</div>
                </div>
              )}
            </div>

            <div className="card-body">
              <h3 style={{marginBottom: '0.5rem'}}>{hostel.name}</h3>
              <p style={{color: '#666', fontSize: '0.9rem', marginBottom: '1rem'}}>
                📍 {hostel.location}
              </p>

              {/* ข้อมูลห้องพัก + Rating ในบรรทัดเดียวกัน */}
              <div style={{display: 'flex', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem'}}>
                {/* ข้อมูลห้องพัก (ซ้าย) */}
                <div style={{flex: 1}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                    <span style={{color: '#666'}}>ราคา:</span>
                    <strong style={{color: '#667eea'}}>฿{parseFloat(hostel.price).toLocaleString()}/คืน</strong>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                    <span style={{color: '#666'}}>ห้องทั้งหมด:</span>
                    <strong>{hostel.total_rooms} ห้อง</strong>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem'}}>
                    <span style={{color: '#666'}}>ห้องว่าง:</span>
                    <strong style={{color: hostel.available_rooms > 0 ? '#28a745' : '#dc3545'}}>
                      {hostel.available_rooms} ห้อง
                    </strong>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}>
                    <span style={{color: '#666'}}>ห้องไม่ว่าง:</span>
                    <strong style={{color: '#dc3545'}}>
                      {hostel.total_rooms - hostel.available_rooms} ห้อง
                    </strong>
                  </div>
                </div>

                {/* Rating Info (ขวาสุด) */}
                <div style={{
                  background: '#f8f9fa',
                  padding: '0.8rem 1rem',
                  borderRadius: '8px',
                  minWidth: '100px',
                  maxWidth: '110px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {hostel.total_reviews > 0 ? (
                    <>
                      <div style={{fontSize: '0.9rem', marginBottom: '0.3rem'}}>
                        {renderStars(hostel.average_rating)}
                      </div>
                      <div style={{
                        fontSize: '1.6rem',
                        fontWeight: 'bold',
                        color: getRatingColor(hostel.average_rating),
                        marginBottom: '0.1rem'
                      }}>
                        {parseFloat(hostel.average_rating || 0).toFixed(1)}
                      </div>
                      <div style={{fontSize: '0.7rem', color: '#666'}}>
                        {hostel.total_reviews} รีวิว
                      </div>
                    </>
                  ) : (
                    <div style={{textAlign: 'center', color: '#999', fontSize: '0.75rem', fontStyle: 'italic'}}>
                      ยังไม่มี<br/>รีวิว
                    </div>
                  )}
                </div>
              </div>

              {/* ปุ่มจัดการ */}
              <div style={{display: 'flex', gap: '0.5rem'}}>
                <button 
                  className="btn-info" 
                  style={{flex: 1}}
                  onClick={() => handleViewRooms(hostel)}
                >
                  🛏️ ดูห้องพัก
                </button>
                <button 
                  className="btn-danger"
                  onClick={() => handleDeleteHostel(hostel.id)}
                >
                  ลบ
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {hostels.length === 0 && (
        <div style={{textAlign: 'center', padding: '3rem'}}>
          <h3>🏨 ยังไม่มีที่พัก</h3>
          <p style={{color: '#666', marginTop: '1rem'}}>
            คลิกปุ่ม "เพิ่มที่พักใหม่" เพื่อเริ่มต้น
          </p>
        </div>
      )}

      {/* Modal แสดงรายละเอียดห้องพัก */}
      {selectedHostelRooms && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }} onClick={() => setSelectedHostelRooms(null)}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            maxWidth: '1200px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
          }} onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div style={{
              padding: '1.5rem',
              borderBottom: '2px solid #e9ecef',
              position: 'sticky',
              top: 0,
              background: 'white',
              zIndex: 10
            }}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <div>
                  <h2 style={{margin: 0, marginBottom: '0.5rem'}}>🛏️ ห้องพัก: {selectedHostelRooms.name}</h2>
                  <p style={{margin: 0, color: '#666'}}>
                    ทั้งหมด {rooms.length} ห้อง | 
                    ว่าง {rooms.filter(r => r.is_available).length} ห้อง | 
                    ไม่ว่าง {rooms.filter(r => !r.is_available).length} ห้อง
                  </p>
                </div>
                <button 
                  onClick={() => setSelectedHostelRooms(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    fontSize: '2rem',
                    cursor: 'pointer',
                    color: '#666',
                    padding: '0.5rem'
                  }}
                >
                  ×
                </button>
              </div>
            </div>

            {/* Room List */}
            <div style={{padding: '1.5rem'}}>
              {loadingRooms ? (
                <div style={{textAlign: 'center', padding: '3rem'}}>
                  <div className="loading">กำลังโหลด...</div>
                </div>
              ) : rooms.length === 0 ? (
                <div style={{textAlign: 'center', padding: '3rem'}}>
                  <h3>ยังไม่มีห้องพัก</h3>
                </div>
              ) : (
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '1rem'
                }}>
                  {rooms.map((room) => (
                    <div key={room.id} style={{
                      border: '2px solid',
                      borderColor: room.is_available ? '#28a745' : '#dc3545',
                      borderRadius: '10px',
                      padding: '1rem',
                      background: room.is_available ? '#f0f9f4' : '#fff5f5',
                      transition: 'all 0.3s'
                    }}>
                      {/* Room Header */}
                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '1rem'
                      }}>
                        <div>
                          <h3 style={{margin: 0, fontSize: '1.3rem'}}>
                            ห้อง {room.room_number}
                          </h3>
                          <span style={{
                            display: 'inline-block',
                            marginTop: '0.5rem',
                            padding: '0.3rem 0.8rem',
                            background: getRoomTypeColor(room.room_type),
                            color: 'white',
                            borderRadius: '20px',
                            fontSize: '0.8rem',
                            fontWeight: '500'
                          }}>
                            {room.room_type}
                          </span>
                        </div>
                        <div style={{
                          padding: '0.5rem 1rem',
                          borderRadius: '20px',
                          background: room.is_available ? '#28a745' : '#dc3545',
                          color: 'white',
                          fontWeight: 'bold',
                          fontSize: '0.9rem'
                        }}>
                          {room.is_available ? '✓ ว่าง' : '✗ ไม่ว่าง'}
                        </div>
                      </div>

                      {/* Room Details */}
                      <div style={{marginBottom: '1rem'}}>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '0.5rem',
                          fontSize: '0.9rem'
                        }}>
                          <span style={{color: '#666'}}>ชั้น:</span>
                          <strong>{room.floor}</strong>
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '0.5rem',
                          fontSize: '0.9rem'
                        }}>
                          <span style={{color: '#666'}}>ผู้เข้าพักสูงสุด:</span>
                          <strong>{room.max_guests} คน</strong>
                        </div>
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '0.5rem',
                          fontSize: '0.9rem'
                        }}>
                          <span style={{color: '#666'}}>ราคา:</span>
                          <strong style={{color: '#667eea'}}>
                            ฿{parseFloat(room.price_per_night).toLocaleString()}
                          </strong>
                        </div>
                      </div>

                      {/* Description */}
                      {room.description && (
                        <div style={{
                          marginBottom: '0.5rem',
                          padding: '0.5rem',
                          background: 'rgba(255,255,255,0.5)',
                          borderRadius: '5px',
                          fontSize: '0.85rem',
                          color: '#666'
                        }}>
                          {room.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .card {
          transition: transform 0.3s, box-shadow 0.3s;
        }

        .card:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 16px rgba(0,0,0,0.15);
        }

        .btn-info {
          padding: 0.6rem 1.2rem;
          border: none;
          border-radius: 8px;
          background: #17a2b8;
          color: white;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
        }

        .btn-info:hover {
          background: #138496;
          transform: translateY(-2px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        }

        .stat-success {
          background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
          color: white;
        }
      `}</style>
    </div>
  );
}

export default OwnerHostelsManagement;