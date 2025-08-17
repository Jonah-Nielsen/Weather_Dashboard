from sqlalchemy import Column, Float, String
from db import Base

class Location(Base):
    __tablename__ = "locations"

    longitude = Column(Float, primary_key=True)
    latitude = Column(Float, primary_key=True)
    name = Column(String, nullable=False)

    