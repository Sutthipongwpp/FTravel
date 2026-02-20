import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';

function Home() {
  const [attractions, setAttractions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttractions();
  }, []);

  const fetchAttractions = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/attractions');
      setAttractions(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error:', error);
      setLoading(false);
    }
  };

  // ฟังก์ชันสำหรับแสดงรูป placeholder ถ้าไม่มีรูป
  const getAttractionImage = (attraction) => {
    if (attraction.image_url) {
      return attraction.image_url;
    }
    // ใช้รูปจาก Unsplash placeholder
    return `https://source.unsplash.com/400x300/?chiangrai,temple,${attraction.id}`;
  };

  if (loading) return <div className="loading">กำลังโหลด...</div>;

  return (
    <div>
      {/* Hero Section */}
      <div className="hero">
        <h1>ยินดีต้อนรับสู่เชียงราย</h1>
        <p>เมืองแห่งศิลปะ วัฒนธรรม และธรรมชาติที่สวยงาม</p>
        <Link to="/hostels" className="btn-primary" style={{marginTop: '1rem'}}>
          เริ่มจองที่พัก
        </Link>
      </div>

      <h2 style={{marginBottom: '1.5rem', color: '#333'}}>สถานที่ท่องเที่ยวยอดนิยม</h2>
      
      <div className="grid">
        {attractions.map((attraction) => (
          <div key={attraction.id} className="card">
            {/* แสดงรูปภาพ */}
            <img 
              src={getAttractionImage(attraction)}
              alt={attraction.name}
              className="card-image"
              onError={(e) => {
                // ถ้ารูปโหลดไม่ได้ ให้แสดง placeholder
                e.target.src = 'https://via.placeholder.com/400x300?text=' + encodeURIComponent(attraction.name);
              }}
            />
            <div className="card-body">
              <h3>{attraction.name}</h3>
              <p style={{color: '#666', margin: '0.5rem 0'}}>📍 {attraction.location}</p>
              <p style={{color: '#555'}}>{attraction.description}</p>
              <p style={{marginTop: '1rem', color: '#ffc107'}}>⭐ {attraction.rating}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Home;