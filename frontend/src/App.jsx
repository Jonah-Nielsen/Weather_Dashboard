import React, { useState, useEffect } from "react";

function App() {
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ lon: "", lat: "", name: "" });

  const API_URL = "http://localhost:8000/Weather/";

  // Fetch all locations from backend
  const fetchLocations = async () => {
    try {
      const res = await fetch(API_URL);
      const data = await res.json();
      setLocations(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Add a location
  const handleAdd = async () => {
    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lon: parseFloat(form.lon),
          lat: parseFloat(form.lat),
          name: form.name,
        }),
      });
      setForm({ lon: "", lat: "", name: "" });
      fetchLocations();
    } catch (err) {
      console.error(err);
    }
  };

  // Delete a location
  const handleDelete = async (lon, lat) => {
    try {
      await fetch(`${API_URL}?lon=${lon}&lat=${lat}`, {
        method: "DELETE",
      });
      fetchLocations();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1>Weather Locations</h1>

      <div style={{ marginBottom: "1rem" }}>
        <input
          type="text"
          name="lon"
          placeholder="Longitude"
          value={form.lon}
          onChange={handleChange}
        />
        <input
          type="text"
          name="lat"
          placeholder="Latitude"
          value={form.lat}
          onChange={handleChange}
        />
        <input
          type="text"
          name="name"
          placeholder="Name"
          value={form.name}
          onChange={handleChange}
        />
        <button onClick={handleAdd}>Add Location</button>
      </div>

      <ul>
        {locations.map((loc) => (
          <li key={`${loc.longitude}-${loc.latitude}`}>
            {loc.name} ({loc.latitude}, {loc.longitude})
            <button
              style={{ marginLeft: "1rem" }}
              onClick={() => handleDelete(loc.longitude, loc.latitude)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
