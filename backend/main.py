from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db import SessionLocal, Base, engine
from pydantic import BaseModel
import openmeteo_requests
import requests_cache
from retry_requests import retry
from datetime import datetime, timedelta
from models import Location

def get_data(cords: tuple):
  lon,lat,timezone_code = cords
  now = datetime.now()
  start_date = now.strftime("%Y-%m-%d")  
  start_hour = now.strftime("%Y-%m-%dT%H:%M")   

  enddate = now + timedelta(days=7) 
  endtime = now + timedelta(hours=24)
  end_date = enddate.strftime("%Y-%m-%d")
  end_hour = endtime.strftime("%Y-%m-%dT%H:%M")

  cache_session = requests_cache.CachedSession('.cache', expire_after = 3600)
  retry_session = retry(cache_session, retries = 5, backoff_factor = 0.2)
  openmeteo = openmeteo_requests.Client(session = retry_session)
  url = "https://api.open-meteo.com/v1/forecast"
  params = {
    "latitude": lat,
    "longitude": lon,
    "hourly": "temperature_2m,weather_code,precipitation_probability,wind_speed_10m,wind_direction_10m,is_day",
    "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code",
    "temperature_unit": "fahrenheit",
    "timezone": timezone_code,
    "start_date": start_date,
    "end_date": end_date,
    "start_hour": start_hour,
    "end_hour": end_hour
  }

  responses = openmeteo.weather_api(url, params=params)

  response = responses[0]
  
  hourly = response.Hourly()
  daily = response.Daily()

  temps   = hourly.Variables(0).ValuesAsNumpy()
  codes   = hourly.Variables(1).ValuesAsNumpy()
  precip   = hourly.Variables(2).ValuesAsNumpy()
  wind_speed   = hourly.Variables(3).ValuesAsNumpy()
  wind_dir   = hourly.Variables(4).ValuesAsNumpy()
  daytime   = hourly.Variables(5).ValuesAsNumpy()
  hourly_data = [
    {
      "temperature": round(float(temps[i]),1),
      "weather_code": int(codes[i]),
      "precipitation": round(float(precip[i]),1),
      "wind_speed": round(float(wind_speed[i]),1),
      "wind_direction": round(float(wind_dir[i]),1),
      "daytime": int(daytime[i]) 
    }
    for i in range(0, 24)
  ]

  maxtemp   = daily.Variables(0).ValuesAsNumpy()
  mintemp   = daily.Variables(1).ValuesAsNumpy()
  precip_prob   = daily.Variables(2).ValuesAsNumpy()
  weather_code   = daily.Variables(3).ValuesAsNumpy()
  daily_data = [
    {
      "max_temperature": round(float(maxtemp[i]), 1),
      "min_temperature": round(float(mintemp[i]), 1),
      "precipitation_probability": round(float(precip_prob[i]), 1),
      "weather_code": int(weather_code[i]),
    }
    for i in range(0, 7)
  ]

  return [hourly_data, daily_data]



class LocationBase(BaseModel):
    lon: float
    lat: float
    name: str

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/Weather/{lon}/{lat}/")
def read_weather_data(lon: float, lat: float):

  data = get_data((lon,lat,"America/Chicago"))
  return [{"hourly": data[0]},{"daily": data[1]}]

@app.get("/Weather/")
def read_db():
  session = SessionLocal()
  try:
    table = session.query(Location).all()
    return [
      {"longitude": t.longitude, "latitude": t.latitude, "name": t.name}
      for t in table
    ]
  finally:
    session.close()
     

@app.post("/Weather/")
def add_weather_location(loc: LocationBase):
  session = SessionLocal()
  try:
      new_location = Location(
          longitude=loc.lon,
          latitude=loc.lat,
          name=loc.name
      )
      session.add(new_location)
      session.commit()
      session.refresh(new_location)
      return {"Lat": new_location.longitude, "Lon": new_location.latitude, "Name": new_location.name}
  finally:
      session.close()

@app.delete("/Weather/")
def delete_weather_location(lon: float,lat: float):
  session = SessionLocal()
  loc_to_delete = session.query(Location).filter_by(longitude=lon, latitude=lat).first()
  if loc_to_delete:
    session.delete(loc_to_delete)
    session.commit()

@app.on_event("startup")
async def startup_event():
  Base.metadata.create_all(bind=engine)


