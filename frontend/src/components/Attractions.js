import React, { useState, useEffect } from 'react';
import axios from 'axios';

function Attractions() {
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAttraction, setSelectedAttraction] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [attractionImages, setAttractionImages] = useState({}); // เก็บรูปภาพแต่ละสถานที่

  useEffect(() => {
    fetchAttractions();
  }, []);

  // Auto-slide effect
  useEffect(() => {
    if (!selectedAttraction || !isAutoPlaying) return;

    const images = getAttractionImages(selectedAttraction);
    if (images.length <= 1) return; // ไม่ต้อง auto-slide ถ้ามีรูปเดียว

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
    }, 3000); // เลื่อนทุก 3 วินาที

    return () => clearInterval(interval);
  }, [selectedAttraction, currentImageIndex, isAutoPlaying]);

  const fetchAttractions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/attractions');
      setAttractions(response.data);
      
      // ดึงรูปภาพทั้งหมด
      fetchAllAttractionImages();
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching attractions:', error);
      setLoading(false);
    }
  };

  // ฟังก์ชันดึงรูปภาพทั้งหมดจาก attraction_images
  const fetchAllAttractionImages = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/attraction-images');
      
      // จัดกลุ่มรูปภาพตาม attraction_id
      const groupedImages = {};
      response.data.forEach(img => {
        if (!groupedImages[img.attraction_id]) {
          groupedImages[img.attraction_id] = [];
        }
        groupedImages[img.attraction_id].push(img);
      });
      
      // เรียงตาม display_order
      Object.keys(groupedImages).forEach(attractionId => {
        groupedImages[attractionId].sort((a, b) => 
          (a.display_order || 0) - (b.display_order || 0)
        );
      });
      
      setAttractionImages(groupedImages);
    } catch (error) {
      console.error('Error fetching attraction images:', error);
    }
  };

  // ฟังก์ชันดึงรูปภาพของสถานที่ท่องเที่ยว
  const getAttractionImages = (attraction) => {
    const images = [];
    
    // ถ้ามีรูปใน attraction_images ให้ใช้จากฐานข้อมูล
    if (attractionImages[attraction.id] && attractionImages[attraction.id].length > 0) {
      attractionImages[attraction.id].forEach(img => {
        images.push(img.image_url);
      });
    } 
    // ถ้าไม่มี ให้ใช้รูปหลักจาก attractions
    else if (attraction.image_url) {
      images.push(attraction.image_url);
    }
    // ถ้าไม่มีเลย ให้ใช้รูป placeholder
    else {
      images.push(`https://via.placeholder.com/800x600?text=${encodeURIComponent(attraction.name)}`);
    }
    
    return images;
  };

  // ฟังก์ชันดึงรูปหลักของสถานที่ (สำหรับแสดงใน card)
  const getAttractionImage = (attraction) => {
    // ถ้ามีรูปใน attraction_images ให้ใช้รูปแรก
    if (attractionImages[attraction.id] && attractionImages[attraction.id].length > 0) {
      return attractionImages[attraction.id][0].image_url;
    }
    
    // ถ้าไม่มีให้ใช้รูปหลักจาก attractions
    if (attraction.image_url) {
      return attraction.image_url;
    }
    
    // ถ้าไม่มีเลยให้ใช้ placeholder
    return `https://via.placeholder.com/600x400?text=${encodeURIComponent(attraction.name)}`;
  };

  const filteredAttractions = attractions.filter(attraction =>
    attraction.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    attraction.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    attraction.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <h1>สถานที่ท่องเที่ยวในเชียงราย</h1>
        <p className="attractions-subtitle">
          ค้นพบสถานที่ท่องเที่ยวที่น่าสนใจมากมายในเมืองเชียงราย
        </p>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 ค้นหาสถานที่ท่องเที่ยว..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="search-result-count">
          พบ {filteredAttractions.length} สถานที่
        </div>
      </div>

      {/* Attractions Grid */}
      <div className="attractions-grid">
        {filteredAttractions.map((attraction) => (
          <div 
            key={attraction.id} 
            className="attraction-card"
            onClick={() => {
              setSelectedAttraction(attraction);
              setCurrentImageIndex(0);
              setIsAutoPlaying(true);
            }}
            style={{
              display: 'grid',
              gridTemplateRows: '250px 1fr',
              overflow: 'hidden'
            }}
          >
            <div className="attraction-image-container" style={{ position: 'relative', overflow: 'hidden' }}>
              <img 
                src={getAttractionImage(attraction)}
                alt={attraction.name}
                className="attraction-image"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/600x400?text=' + encodeURIComponent(attraction.name);
                }}
              />
              <div className="attraction-rating-badge">
                {renderStars(attraction.rating)} {attraction.rating}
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
              <h3 className="attraction-title">{attraction.name}</h3>
              <p className="attraction-location">
                📍 {attraction.location}
              </p>
              <p 
                className="attraction-description"
                style={{ flexGrow: 1 }}
              >
                {attraction.description}
              </p>
              
              {/* แสดงจำนวนอีเว้นท์ */}
              {attraction.events && attraction.events.length > 0 && (
                <div style={{
                  background: '#fff3cd',
                  padding: '0.5rem',
                  borderRadius: '5px',
                  fontSize: '0.9rem',
                  color: '#856404'
                }}>
                  🎉 มี {attraction.events.length} อีเว้นท์สำคัญ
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
        ))}
      </div>

      {/* No Results */}
      {filteredAttractions.length === 0 && (
        <div className="no-results">
          <h3>😕 ไม่พบสถานที่ท่องเที่ยว</h3>
          <p>ลองค้นหาด้วยคำอื่นดูนะครับ</p>
        </div>
      )}

      {/* Modal - Attraction Details with Image Carousel */}
      {selectedAttraction && (
        <div className="modal-overlay" onClick={() => setSelectedAttraction(null)}>
          <div 
            className="modal-content attraction-modal-large" 
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '1200px' }}
          >
            <button 
              className="modal-close"
              onClick={() => setSelectedAttraction(null)}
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
                src={getAttractionImages(selectedAttraction)[currentImageIndex]}
                alt={selectedAttraction.name}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/1200x400?text=' + encodeURIComponent(selectedAttraction.name);
                }}
              />
              
              {/* Navigation Buttons - แสดงเฉพาะเมื่อมีรูปมากกว่า 1 รูป */}
              {getAttractionImages(selectedAttraction).length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      prevImage(getAttractionImages(selectedAttraction));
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
                      nextImage(getAttractionImages(selectedAttraction));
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
                    {currentImageIndex + 1} / {getAttractionImages(selectedAttraction).length}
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
                    {getAttractionImages(selectedAttraction).map((_, index) => (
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
              <h2>{selectedAttraction.name}</h2>
              
              <div className="modal-info">
                <div className="info-item">
                  <span className="info-label">📍 สถานที่</span>
                  <span className="info-value">{selectedAttraction.location}</span>
                </div>
                
                <div className="info-item">
                  <span className="info-label">⭐ คะแนน</span>
                  <span className="info-value">
                    {renderStars(selectedAttraction.rating)} {selectedAttraction.rating}/5
                  </span>
                </div>

                <div className="info-item">
                  <span className="info-label">🕐 เวลาเปิด-ปิด</span>
                  <span className="info-value">{selectedAttraction.opening_hours || 'ไม่ระบุ'}</span>
                </div>

                <div className="info-item">
                  <span className="info-label">💰 ค่าเข้าชม</span>
                  <span className="info-value">{selectedAttraction.entrance_fee || 'ไม่ระบุ'}</span>
                </div>
              </div>
              
              <div className="modal-description">
                <h3>📖 รายละเอียด</h3>
                <p>{selectedAttraction.description}</p>
              </div>

              {/* Google Map */}
              {selectedAttraction.latitude && selectedAttraction.longitude && (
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
                      src={`https://www.google.com/maps?q=${selectedAttraction.latitude},${selectedAttraction.longitude}&hl=th&z=15&output=embed`}
                      allowFullScreen
                    />
                  </div>
                  <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${selectedAttraction.latitude},${selectedAttraction.longitude}`}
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

              {/* Events Section */}
              {selectedAttraction.events && selectedAttraction.events.length > 0 && (
                <div className="modal-events">
                  <h3>🎉 อีเว้นท์และเทศกาลสำคัญ</h3>
                  <div className="events-grid">
                    {selectedAttraction.events.map((event, index) => (
                      <div key={index} className="event-card">
                        <div className="event-header">
                          <h4>{event.name}</h4>
                          <span className="event-date">📅 {event.date}</span>
                        </div>
                        <p className="event-description">{event.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="modal-tips">
                <h3>💡 เคล็ดลับการท่องเที่ยว</h3>
                <ul>
                  <li>แนะนำมาในช่วงเช้าเพื่อหลีกเลี่ยงนักท่องเที่ยวจำนวนมาก</li>
                  <li>สวมใส่เสื้อผ้าสุภาพเมื่อเข้าวัด</li>
                  <li>เตรียมน้ำดื่มและครีมกันแดด</li>
                  <li>ตรวจสอบเวลาเปิด-ปิดก่อนเดินทาง</li>
                  <li>เช็คอีเว้นท์พิเศษก่อนไปเยี่ยมชม</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Attractions;