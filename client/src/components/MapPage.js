import React, { useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
  Popup
} from 'react-leaflet';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

import './MapPage.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const MAPTILER_KEY = '';
const DEFAULT_COORDS = [12.9716, 77.5946]; // Bengaluru

function RecenterMap({ lat, lng }) {
  const map = useMap();
  map.setView([lat, lng], 12);
  return null;
}

function ClickHandler({ setMarker, activeField, setInputs }) {
  useMapEvents({
    async click(e) {
      const { lat, lng } = e.latlng;
      try {
        const res = await axios.get(
          `https://api.maptiler.com/geocoding/${lng},${lat}.json`,
          { params: { key: MAPTILER_KEY } }
        );
        const placeName = res.data.features[0]?.place_name || 'Selected location';
        setMarker(prev => ({
          ...prev,
          [activeField]: { coords: [lat, lng], label: placeName }
        }));
        setInputs(prev => ({
          ...prev,
          [activeField]: placeName
        }));
      } catch (err) {
        console.error('Reverse geocoding failed:', err);
      }
    }
  });
  return null;
}

const MapPage = () => {
  const navigate = useNavigate();
  const [activeField, setActiveField] = useState('source');
  const [inputs, setInputs] = useState({ source: '', destination: '', startDate: '', endDate: '' });
  const [markers, setMarkers] = useState({
    source: { coords: DEFAULT_COORDS, label: 'Bengaluru' },
    destination: null
  });

  const updateMarker = async (field) => {
    const query = inputs[field];
    if (!query) return;
    try {
      const res = await axios.get(`https://api.maptiler.com/geocoding/${query}.json`, {
        params: { key: MAPTILER_KEY }
      });
      const coords = res.data.features[0].geometry.coordinates;
      const label = res.data.features[0].place_name;
      setMarkers(prev => ({
        ...prev,
        [field]: { coords: [coords[1], coords[0]], label }
      }));
    } catch (err) {
      console.error(`Geocoding failed for ${field}:`, err);
    }
  };

  const handleInputChange = (field) => (e) => {
    setInputs({ ...inputs, [field]: e.target.value });
  };

  return (
    <div className="mappage-wrapper">
      <header className="header-bar">
        <h1>M A R C O P O L O</h1>
      </header>

      <div className="mappage-container">
        <aside className="sidebar">
          

          <div className="map-form">
            <input
              type="text"
              placeholder="Source location"
              value={inputs.source}
              onChange={handleInputChange('source')}
              onFocus={() => setActiveField('source')}
              onBlur={() => updateMarker('source')}
            />

            <input
              type="text"
              placeholder="Destination location"
              value={inputs.destination}
              onChange={handleInputChange('destination')}
              onFocus={() => setActiveField('destination')}
              onBlur={() => updateMarker('destination')}
            />

            <input
              type="date"
              placeholder="Start Date"
              value={inputs.startDate}
              onChange={handleInputChange('startDate')}
            />

            <input
              type="date"
              placeholder="End Date"
              value={inputs.endDate}
              onChange={handleInputChange('endDate')}
            />
          </div>

          <button
            className="button plan-btn"
            disabled={
              !markers.source || !markers.destination || !inputs.startDate || !inputs.endDate
            }
            onClick={() =>
              navigate('/planner', {
                state: {
                  source: markers.source?.label || '',
                  destination: markers.destination?.label || '',
                  startDate: inputs.startDate,
                  endDate: inputs.endDate
                }
              })
            }
          >
            Plan Trip
          </button>
        </aside>

        <main className="main-content">
          <div className="mapbox">
            <MapContainer center={DEFAULT_COORDS} zoom={6} className="map-container">
              <TileLayer
                url={`https://api.maptiler.com/maps/streets/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`}
                attribution='&copy; <a href="https://www.maptiler.com/">MapTiler</a>'
              />

              <ClickHandler setMarker={setMarkers} activeField={activeField} setInputs={setInputs} />

              {markers.source && (
                <>
                  <Marker position={markers.source.coords}>
                    <Popup>Source: {markers.source.label}</Popup>
                  </Marker>
                  <RecenterMap lat={markers.source.coords[0]} lng={markers.source.coords[1]} />
                </>
              )}
              {markers.destination && (
                <Marker position={markers.destination.coords}>
                  <Popup>Destination: {markers.destination.label}</Popup>
                </Marker>
              )}
            </MapContainer>
          </div>
        </main>
      </div>
    </div>
  );
};

export default MapPage;
