import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

function Hostels({ user }) {
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHostel, setSelectedHostel] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [hostelImages, setHostelImages] = useState({});

  useEffect(() => {
    fetchHostels();
  }, []);

  // Auto-slide effect
  useEffect(() => {
    if (!selectedHostel || !isAutoPlaying) return;

    const images = getHostelImages(selectedHostel);
    if (images.length <= 1) return; // ไม่ต้อง auto-slide ถ้ามีรูปเดียว

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3000); // เลื่อนทุก 3 วินาที

    return () => clearInterval(interval);
  }, [selectedHostel, currentImageIndex, isAutoPlaying]);

  const fetchHostels = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/hostels');
      setHostels(response.data);
      
      // ดึงรูปภาพทั้งหมด
      fetchAllHostelImages();
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching hostels:', error);
      setLoading(false);
    }
  };

  // ฟังก์ชันดึงรูปภาพทั้งหมดจาก hostel_images
  const fetchAllHostelImages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/hostel-images');
      
      // จัดกลุ่มรูปภาพตาม hostel_id
      const groupedImages = {};
      response.data.forEach(img => {
        if (!groupedImages[img.hostel_id]) {
          groupedImages[img.hostel_id] = [];
        }
        groupedImages[img.hostel_id].push(img);
      });
      
      // เรียงตาม display_order
      Object.keys(groupedImages).forEach(hostelId => {
        groupedImages[hostelId].sort((a, b) => 
          (a.display_order || 0) - (b.display_order || 0)
        );
      });
      
      setHostelImages(groupedImages);
    } catch (error) {
      console.error('Error fetching hostel images:', error);
    }
  };

  // ฟังก์ชันดึงรูปภาพของที่พัก
  const getHostelImages = (hostel) => {
    const images = [];
    
    // ถ้ามีรูปใน hostel_images ให้ใช้จากฐานข้อมูล
    if (hostelImages[hostel.id] && hostelImages[hostel.id].length > 0) {
      hostelImages[hostel.id].forEach(img => {
        images.push(img.image_url);
      });
    } 
    // ถ้าไม่มี ให้ใช้รูปหลักจาก hostels
    else if (hostel.image_url) {
      images.push(hostel.image_url);
    }
    // ถ้าไม่มีเลย ให้ใช้รูป placeholder
    else {
      images.push(`https://via.placeholder.com/800x600?text=${encodeURIComponent(hostel.name)}`);
    }
    
    return images;
  };

  // ฟังก์ชันดึงรูปหลักของที่พัก (สำหรับแสดงใน card)
  const getHostelImage = (hostel) => {
    // ถ้ามีรูปใน hostel_images ให้ใช้รูปแรก
    if (hostelImages[hostel.id] && hostelImages[hostel.id].length > 0) {
      return hostelImages[hostel.id][0].image_url;
    }
    
    // ถ้าไม่มีให้ใช้รูปหลักจาก hostels
    if (hostel.image_url) {
      return hostel.image_url;
    }
    
    // ถ้าไม่มีเลยให้ใช้ placeholder
    return `https://via.placeholder.com/600x400?text=${encodeURIComponent(hostel.name)}`;
  };

  const renderStars = (rating) => {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    return (
      <>
        {'⭐'.repeat(fullStars)}
        {hasHalfStar && '⭐'}
        {'☆'.repeat(emptyStars)}
      </>
    );
  };

  const filteredHostels = hostels.filter(hostel =>
    hostel.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    hostel.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (hostel.description && hostel.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const nextImage = (images) => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = (images) => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  if (loading) return <div className="loading">กำลังโหลดข้อมูล...</div>;

  return (
    <div>
      {/* Header */}
      <div className="attractions-header">
        <h1>ที่พักในเชียงราย</h1>
        <p className="attractions-subtitle">
          เลือกที่พักที่เหมาะกับคุณจากที่พักคุณภาพมากมาย
        </p>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 ค้นหาที่พัก..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="search-result-count">
          พบ {filteredHostels.length} ที่พัก
        </div>
      </div>

      {/* Hostels Grid */}
      <div className="attractions-grid">
        {filteredHostels.map((hostel) => {
          const facilities = hostel.facilities ? hostel.facilities.split(',') : [];
          
          return (
            <div 
              key={hostel.id} 
              className="attraction-card"
              onClick={() => {
                setSelectedHostel(hostel);
                setCurrentImageIndex(0);
                setIsAutoPlaying(true);
              }}
              style={{
                display: 'grid',
                gridTemplateRows: '250px 1fr',
                cursor: 'pointer',
                overflow: 'hidden'
              }}
            >
              <div className="attraction-image-container" style={{ position: 'relative', overflow: 'hidden' }}>
                <img 
                  src={getHostelImage(hostel)}
                  alt={hostel.name}
                  className="attraction-image"
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/600x400?text=' + encodeURIComponent(hostel.name);
                  }}
                />
                <div className="attraction-rating-badge">
                  {hostel.total_reviews > 0 ? (
                    <>
                      {renderStars(hostel.average_rating)} {parseFloat(hostel.average_rating).toFixed(1)} ({hostel.total_reviews} รีวิว)
                    </>
                  ) : (
                    <span style={{fontSize: '0.85rem'}}>ยังไม่มีรีวิว</span>
                  )}
                </div>
                <div 
                  style={{
                    position: 'absolute',
                    bottom: '1rem',
                    left: '1rem',
                    background: 'rgba(58, 123, 213, 0.95)',
                    color: 'white',
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
                  }}
                >
                  ฿{hostel.price}/คืน
                </div>
              </div>
              
              <div 
                className="attraction-content"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem'
                }}
              >
                <h3 className="attraction-title">{hostel.name}</h3>
                
                <p className="attraction-location">
                  📍 {hostel.location}
                </p>

                {hostel.description && (
                  <p 
                    className="attraction-description"
                    style={{ flexGrow: 1 }}
                  >
                    {hostel.description}
                  </p>
                )}

                {/* Facilities */}
                {facilities.length > 0 && (
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem'
                  }}>
                    {facilities.slice(0, 3).map((facility, index) => (
                      <span 
                        key={index}
                        style={{
                          fontSize: '0.85rem',
                          color: '#666',
                          background: '#f0f0f0',
                          padding: '0.3rem 0.6rem',
                          borderRadius: '5px'
                        }}
                      >
                        {facility.trim()}
                      </span>
                    ))}
                    {facilities.length > 3 && (
                      <span style={{
                        fontSize: '0.85rem',
                        color: '#666',
                        background: '#f0f0f0',
                        padding: '0.3rem 0.6rem',
                        borderRadius: '5px'
                      }}>
                        +{facilities.length - 3} เพิ่มเติม
                      </span>
                    )}
                  </div>
                )}
                
                <button 
                  className="btn-view-details"
                  style={{ marginTop: 'auto' }}
                >
                  ดูรายละเอียด
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* No Results */}
      {filteredHostels.length === 0 && (
        <div className="no-results">
          <h3>😕 ไม่พบที่พัก</h3>
          <p>ลองค้นหาด้วยคำอื่นดูนะครับ</p>
        </div>
      )}

      {/* Modal - Hostel Details with Image Carousel */}
      {selectedHostel && (
        <div className="modal-overlay" onClick={() => setSelectedHostel(null)}>
          <div 
            className="modal-content attraction-modal-large" 
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '1200px' }}
          >
            <button 
              className="modal-close"
              onClick={() => setSelectedHostel(null)}
            >
              ✕
            </button>
            
            {/* Image Carousel */}
            <div 
              style={{ position: 'relative', height: '500px', overflow: 'hidden', background: '#000' }}
              onMouseEnter={() => setIsAutoPlaying(false)}
              onMouseLeave={() => setIsAutoPlaying(true)}
            >
              <img 
                src={getHostelImages(selectedHostel)[currentImageIndex]}
                alt={selectedHostel.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/1200x400?text=' + encodeURIComponent(selectedHostel.name);
                }}
              />
              
              {/* Navigation Buttons - แสดงเฉพาะเมื่อมีรูปมากกว่า 1 รูป */}
              {getHostelImages(selectedHostel).length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage(getHostelImages(selectedHostel));
                    }}
                    style={{
                      position: 'absolute',
                      left: '1rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(0, 0, 0, 0.5)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '50px',
                      height: '50px',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'background 0.3s',
                      zIndex: 10
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.7)'}
                    onMouseLeave={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.5)'}
                  >
                    ‹
                  </button>
                  
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      nextImage(getHostelImages(selectedHostel));
                    }}
                    style={{
                      position: 'absolute',
                      right: '1rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'rgba(0, 0, 0, 0.5)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '50%',
                      width: '50px',
                      height: '50px',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'background 0.3s',
                      zIndex: 10
                    }}
                    onMouseEnter={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.7)'}
                    onMouseLeave={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.5)'}
                  >
                    ›
                  </button>
                  
                  {/* Image Counter */}
                  <div style={{
                    position: 'absolute',
                    bottom: '1rem',
                    right: '1rem',
                    background: 'rgba(0, 0, 0, 0.6)',
                    color: 'white',
                    padding: '0.5rem 1rem',
                    borderRadius: '20px',
                    fontSize: '0.9rem',
                    zIndex: 10
                  }}>
                    {currentImageIndex + 1} / {getHostelImages(selectedHostel).length}
                  </div>
                  
                  {/* Thumbnail Dots */}
                  <div style={{
                    position: 'absolute',
                    bottom: '1rem',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    gap: '0.5rem',
                    zIndex: 10
                  }}>
                    {getHostelImages(selectedHostel).map((_, index) => (
                      <button
                        key={index}
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentImageIndex(index);
                        }}
                        style={{
                          width: currentImageIndex === index ? '30px' : '10px',
                          height: '10px',
                          borderRadius: '5px',
                          border: 'none',
                          background: currentImageIndex === index ? 'white' : 'rgba(255, 255, 255, 0.5)',
                          cursor: 'pointer',
                          transition: 'all 0.3s'
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            
            <div className="modal-body" style={{ padding: '2rem' }}>
              <h2>{selectedHostel.name}</h2>
              
              <div className="modal-info">
                <div className="info-item">
                  <span className="info-label">📍 สถานที่</span>
                  <span className="info-value">{selectedHostel.location}</span>
                </div>
                
                <div className="info-item">
                  <span className="info-label">⭐ คะแนน</span>
                  <span className="info-value">
                    {selectedHostel.total_reviews > 0 ? (
                      <>
                        {renderStars(selectedHostel.average_rating)} {parseFloat(selectedHostel.average_rating).toFixed(1)}/5 ({selectedHostel.total_reviews} รีวิว)
                      </>
                    ) : (
                      <span style={{color: '#999', fontStyle: 'italic'}}>ยังไม่มีรีวิว</span>
                    )}
                  </span>
                </div>

                <div className="info-item">
                  <span className="info-label">💰 ราคา</span>
                  <span className="info-value">฿{selectedHostel.price}/คืน</span>
                </div>

                {selectedHostel.phone && (
                  <div className="info-item">
                    <span className="info-label">📞 โทรศัพท์</span>
                    <span className="info-value">{selectedHostel.phone}</span>
                  </div>
                )}
              </div>

              {selectedHostel.address && (
                <div className="modal-info" style={{ marginTop: '1rem' }}>
                  <div className="info-item">
                    <span className="info-label">📮 ที่อยู่</span>
                    <span className="info-value">{selectedHostel.address}</span>
                  </div>
                </div>
              )}

              <div className="modal-info" style={{ marginTop: '1rem' }}>
                {selectedHostel.check_in_time && (
                  <div className="info-item">
                    <span className="info-label">🕐 เช็คอิน</span>
                    <span className="info-value">{selectedHostel.check_in_time}</span>
                  </div>
                )}
                
                {selectedHostel.check_out_time && (
                  <div className="info-item">
                    <span className="info-label">🕐 เช็คเอาท์</span>
                    <span className="info-value">{selectedHostel.check_out_time}</span>
                  </div>
                )}
              </div>
              
              {selectedHostel.description && (
                <div className="modal-description">
                  <h3>📖 รายละเอียด</h3>
                  <p>{selectedHostel.description}</p>
                </div>
              )}

              {/* Facilities */}
              {selectedHostel.facilities && (
                <div className="modal-description">
                  <h3>✨ สิ่งอำนวยความสะดวก</h3>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                    gap: '0.8rem',
                    marginTop: '1rem'
                  }}>
                    {selectedHostel.facilities.split(',').map((facility, index) => (
                      <div 
                        key={index} 
                        style={{
                          color: '#555',
                          padding: '0.7rem',
                          background: '#f8f9fa',
                          borderRadius: '5px',
                          fontSize: '0.95rem'
                        }}
                      >
                        ✓ {facility.trim()}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Google Map */}
              {selectedHostel.latitude && selectedHostel.longitude && (
                <div className="modal-map">
                  <h3>🗺️ แผนที่</h3>
                  <div style={{ 
                    width: '100%', 
                    height: '400px', 
                    borderRadius: '10px', 
                    overflow: 'hidden',
                    border: '2px solid #e0e0e0'
                  }}>
                    <iframe
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      style={{ border: 0 }}
                      src={`https://www.google.com/maps?q=${selectedHostel.latitude},${selectedHostel.longitude}&hl=th&z=15&output=embed`}
                      allowFullScreen
                    />
                  </div>
                  <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selectedHostel.latitude},${selectedHostel.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                      style={{ display: 'inline-block' }}
                    >
                      เปิดใน Google Maps
                    </a>
                  </div>
                </div>
              )}

              <div className="modal-tips">
                <h3>💡 เคล็ดลับการเข้าพัก</h3>
                <ul>
                  <li>ตรวจสอบเวลาเช็คอินและเช็คเอาท์ก่อนเดินทาง</li>
                  <li>จองล่วงหน้าเพื่อรับราคาพิเศษ</li>
                  <li>ติดต่อที่พักหากมีความต้องการพิเศษ</li>
                  <li>เตรียมเอกสารแสดงตัวตนสำหรับการเช็คอิน</li>
                  <li>สอบถามเกี่ยวกับอุปกรณ์อำนวยความสะดวกเพิ่มเติม</li>
                </ul>
              </div>

              {/* Booking Button */}
              <div style={{
                marginTop: '2rem',
                paddingTop: '2rem',
                borderTop: '2px solid #e0e0e0'
              }}>
                <Link 
                  to={user ? `/booking/${selectedHostel.id}` : '/login'}
                  className="btn-primary"
                  style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '1rem',
                    borderRadius: '10px',
                    fontSize: '1.1rem',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    transition: 'all 0.3s',
                    textDecoration: 'none',
                    display: 'block',
                    textAlign: 'center'
                  }}
                >
                  จองห้องพักนี้
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Hostels;