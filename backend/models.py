from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from pydantic import BaseModel
from typing import List, Optional
from database import Base

# --- SQLAlchemy Models ---

class DBMedicine(Base):
    __tablename__ = "medicines"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    description = Column(String, nullable=True)
    dosage = Column(String, nullable=False)
    price = Column(Float, nullable=False)
    stock = Column(Integer, nullable=False, default=0)
    category = Column(String, nullable=False)

    pickups = relationship("DBPickup", back_populates="medicine")

class DBPickup(Base):
    __tablename__ = "pickups"

    id = Column(Integer, primary_key=True, index=True)
    medicine_id = Column(Integer, ForeignKey("medicines.id"), nullable=False)
    patient_name = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    pickup_time = Column(String, nullable=False)  # ISO string or specific format
    status = Column(String, nullable=False, default="PENDING")  # PENDING, COMPLETED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)

    medicine = relationship("DBMedicine", back_populates="pickups")


# --- Pydantic Schemas ---

class MedicineBase(BaseModel):
    name: str
    description: Optional[str] = None
    dosage: str
    price: float
    stock: int
    category: str

class MedicineCreate(MedicineBase):
    pass

class MedicineUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    dosage: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    category: Optional[str] = None

class MedicineResponse(MedicineBase):
    id: int

    class Config:
        from_attributes = True


class PickupBase(BaseModel):
    medicine_id: int
    patient_name: str
    quantity: int
    pickup_time: str

class PickupCreate(PickupBase):
    pass

class PickupResponse(PickupBase):
    id: int
    status: str
    created_at: datetime
    medicine: Optional[MedicineResponse] = None

    class Config:
        from_attributes = True
