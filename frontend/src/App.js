import React, { useState, useEffect } from "react";
import sunny from "./images/sunny.png";
import moon from "./images/moon.png";
import partlycloudyday from "./images/partlycloudyday.png";
import partlycloudynight from "./images/partlycloudynight.png";
import cloudy from "./images/cloudy.png";
import rain from "./images/rain.png";
import sleet from "./images/sleet.png";
import raining from "./images/raining.png";
import snowing from "./images/snowing.png";
import thunder from "./images/thunderstormrain.png";

let hourNum;
let AmOrPm;
let locationName = "name";

function getWeatherIcon(code, daytime) {
  if (code === 0) return daytime ? sunny : moon;
  if (code === 1 || code === 2)
    return daytime ? partlycloudyday : partlycloudynight;
  if (code === 3 || code === 45 || code === 48) return cloudy;
  if (code >= 51 && code <= 55) return rain;
  if ([56, 57, 66, 67].includes(code)) return sleet;
  if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return raining;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return snowing;
  if (code === 95) return thunder;

  return cloudy;
}

function degToCompass(deg) {
  const directions = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  const index = Math.floor(deg / 22.5 + 0.5) % 16;
  return directions[index];
}

function getHourlyHours(i) {
  if (i + hourNum > 24) {
    const hour = hourNum + i - 24;
    return String(hour) + " " + AmOrPm;
  } else if (i + hourNum > 12) {
    const hour = hourNum + i - 12;
    let temp;
    if (AmOrPm === "AM") {
      temp = "PM";
    } else {
      temp = "AM";
    }
    return String(hour) + " " + temp;
  } else {
    const hour = hourNum + i;
    return String(hour) + " " + AmOrPm;
  }
}

function getDailyDays(i) {
  const currentDay = new Date();
  const dates = [];
  const nextDay = new Date();
  nextDay.setDate(currentDay.getDate() + i); // add i days
  const dayString = nextDay.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
  });
  return dayString;
}

function setLocationName(loc) {
  locationName = loc.name;
}

function App() {
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ lon: "", lat: "", name: "" });
  const [activeLocation, setActiveLocation] = useState(null);
  const [showLocations, setShowLocations] = useState(false);

  const [currentWeather, setCurrentWeather] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [daily, setDaily] = useState([]);

  const currentTime = new Date();

  const currentDay = currentTime.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
  });

  hourNum = currentTime.getHours() % 12 || 12; // converts 0 → 12

  // am/pm part
  AmOrPm = currentTime.getHours() >= 12 ? "PM" : "AM";

  const API_URL = "http://localhost:8000/Weather/";

  // Load saved locations on startup
  const fetchLocations = async () => {
    const res = await fetch(API_URL);
    const data = await res.json();
    setLocations(data);
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // Add a location
  const handleAdd = async () => {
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
  };

  // Delete a location
  const handleDelete = async (lon, lat) => {
    await fetch(`${API_URL}?lon=${lon}&lat=${lat}`, { method: "DELETE" });
    fetchLocations();
  };

  // When activeLocation changes, get weather for it
  useEffect(() => {
    if (!activeLocation) return;

    fetch(`${API_URL}${activeLocation.longitude}/${activeLocation.latitude}`)
      .then((res) => res.json())
      .then((data) => {
        setHourly(data[0].hourly);
        setDaily(data[1].daily);
        setCurrentWeather(data[0].hourly[0]);
      });
  }, [activeLocation]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  return (
    <div
      style={{
        padding: "2rem",
        backgroundColor: "#dfd8d8ff",
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
      }}
    >
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={() => setShowLocations(!showLocations)}
          style={{
            backgroundColor: "#82b0d6ff",
            padding: "1rem",
            borderRadius: "8px",
          }}
        >
          {showLocations ? "Hide Locations" : "Select Location"}
        </button>
      </div>

      {showLocations && (
        <div>
          <h1>Weather Locations</h1>

          {/* Add Location */}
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

          {/* Locations List */}
          <ul>
            {locations.map((loc) => (
              <li
                key={`${loc.longitude}-${loc.latitude}`}
                onClick={() => {
                  setActiveLocation(loc);
                  setLocationName(loc);
                }} // Select location
                style={{
                  cursor: "pointer",
                  backgroundColor: "#cac5c5ff",
                  padding: "0.5rem",
                  borderRadius: "4px",
                }}
              >
                {loc.name} ({loc.latitude}, {loc.longitude})
                <button
                  style={{ marginLeft: "1rem" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(loc.longitude, loc.latitude);
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!activeLocation && (
        <p
          style={{
            marginTop: "1rem",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          Select a location from the dropdown above to view the weather.
        </p>
      )}

      {/* Weather Data */}
      {activeLocation && (
        <div style={{ marginTop: "2rem" }}>
          <h1>{activeLocation.name}</h1>
          <div
            style={{
              backgroundColor: "#8ec1ebff",
              padding: "1rem",
              borderRadius: "8px",
              marginTop: "2rem",
            }}
          >
            <h2>Current Weather</h2>
            {currentWeather && (
              <p
                style={{
                  display: "flex",
                  padding: "1rem",
                  marginRight: "1rem",
                  justifyContent: "center",
                  alignItems: "center",
                  marginRight: "1rem",
                  marginTop: "1rem",
                  backgroundColor: "#82b0d6ff",
                  padding: "1rem",
                  borderRadius: "8px",
                }}
              >
                <h4 style={{ padding: "1rem" }}>Temperature:</h4>
                <h4 style={{ padding: "1rem", marginRight: "1rem" }}>
                  {currentWeather.temperature}°F
                </h4>{" "}
                <h4 style={{ padding: "1rem", marginRight: "1rem" }}>
                  <img
                    src={rain}
                    alt="Weather icon"
                    style={{ width: "20px", height: "20px" }}
                  />{" "}
                  {currentWeather.precipitation}"
                </h4>
                <h4 style={{ padding: "1rem", marginRight: "1rem" }}>
                  wind speed: {currentWeather.wind_speed} mph
                </h4>
                <h4 style={{}}>wind direction: </h4>
                <h3 style={{ padding: "1rem", marginRight: "3rem" }}>
                  {" "}
                  {degToCompass(currentWeather.wind_direction)}{" "}
                </h3>
                <img
                  src={getWeatherIcon(
                    currentWeather.weather_code,
                    currentWeather.daytime
                  )}
                  alt="Weather icon"
                  style={{
                    padding: "1rem",
                    width: "100px",
                    height: "100px",
                  }}
                />
              </p>
            )}
          </div>
          <div
            style={{
              backgroundColor: "#8ec1ebff",
              padding: "1rem",
              borderRadius: "8px",
              marginTop: "2rem",
            }}
          >
            <h3>Hourly Forecast</h3>
            <div style={{ display: "flex", overflowX: "auto" }}>
              {hourly.map((h, i) => (
                <div
                  key={i}
                  style={{
                    marginRight: "1rem",
                    marginTop: "1rem",
                    backgroundColor: "#82b0d6ff",
                    padding: "1rem",
                    borderRadius: "8px",
                  }}
                >
                  <h4>{getHourlyHours(i)}</h4>
                  <img
                    src={getWeatherIcon(h.weather_code, h.daytime)}
                    alt="Weather icon"
                    style={{ width: "75px", height: "75px" }}
                  />
                  <div>{h.temperature}°F</div>{" "}
                  <div>
                    <img
                      src={rain}
                      alt="Weather icon"
                      style={{ width: "20px", height: "20px" }}
                    />{" "}
                    {h.precipitation}"
                  </div>
                  <div style={{ fontSize: "11px" }}>
                    wind speed: {h.wind_speed} mph
                  </div>
                  <div style={{ fontSize: "11px" }}>wind direction: </div>
                  <div> {degToCompass(h.wind_direction)} </div>
                </div>
              ))}
            </div>
          </div>
          <div
            style={{
              backgroundColor: "#8ec1ebff",
              padding: "1rem",
              borderRadius: "8px",
              marginTop: "2rem",
            }}
          >
            <h3>Daily Forecast</h3>

            <div style={{ display: "flex", overflowX: "auto" }}>
              {daily.map((d, i) => (
                <div
                  key={i}
                  style={{
                    marginRight: "1rem",
                    marginTop: "1rem",
                    backgroundColor: "#82b0d6ff",
                    padding: "1rem",
                    borderRadius: "8px",
                  }}
                >
                  <h4>{getDailyDays(i)}</h4>
                  <img
                    src={getWeatherIcon(d.weather_code, 1)}
                    alt="Weather icon"
                    style={{ width: "75px", height: "75px" }}
                  />
                  <div style={{ marginTop: "1rem" }}>
                    Max Temp: {d.max_temperature}°F{" "}
                  </div>{" "}
                  <div style={{ marginTop: "1rem" }}>
                    {" "}
                    Min Temp: {d.min_temperature}°F{" "}
                  </div>
                  <div style={{ marginTop: "1rem" }}>
                    <img
                      src={rain}
                      alt="Weather icon"
                      style={{ width: "25px", height: "25px" }}
                    />{" "}
                    {d.precipitation_probability}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <footer style={{ marginTop: "2rem", textAlign: "center" }}>
        This is free software which is not meant for commercial use
      </footer>
    </div>
  );
}

export default App;
