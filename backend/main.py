from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import database
import models
from database import engine, get_db

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediPick API", version="1.0.0")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For demo purposes, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed initial data if the database is empty
def seed_data(db: Session):
    existing = db.query(models.DBMedicine).first()
    if not existing:
        initial_medicines = [
            models.DBMedicine(
                name="Paracetamol",
                description="Common pain reliever and fever reducer.",
                dosage="500mg",
                price=5.99,
                stock=50,
                category="Analgesics"
            ),
            models.DBMedicine(
                name="Amoxicillin",
                description="Penicillin-type antibiotic used to treat bacterial infections.",
                dosage="250mg",
                price=12.50,
                stock=30,
                category="Antibiotics"
            ),
            models.DBMedicine(
                name="Ibuprofen",
                description="Nonsteroidal anti-inflammatory drug (NSAID) to reduce pain, fever, and inflammation.",
                dosage="400mg",
                price=7.25,
                stock=40,
                category="Analgesics"
            ),
            models.DBMedicine(
                name="Cetirizine",
                description="Antihistamine used to treat allergies, hay fever, and angioedema.",
                dosage="10mg",
                price=8.99,
                stock=25,
                category="Antihistamines"
            ),
            models.DBMedicine(
                name="Metformin",
                description="Oral diabetes medicine that helps control blood sugar levels.",
                dosage="850mg",
                price=15.00,
                stock=60,
                category="Antidiabetics"
            ),
            models.DBMedicine(
                name="Atorvastatin",
                description="Statin medication used to prevent cardiovascular disease and lower lipids.",
                dosage="20mg",
                price=18.50,
                stock=20,
                category="Cardiovascular"
            ),
        ]
        db.add_all(initial_medicines)
        db.commit()

@app.on_event("startup")
def startup_event():
    db = database.SessionLocal()
    try:
        seed_data(db)
    finally:
        db.close()

# --- Health Check ---
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "medipick-api"}

# --- Medicine Endpoints ---

@app.get("/medicines", response_model=List[models.MedicineResponse])
def get_medicines(db: Session = Depends(get_db)):
    return db.query(models.DBMedicine).all()

@app.get("/medicines/{medicine_id}", response_model=models.MedicineResponse)
def get_medicine(medicine_id: int, db: Session = Depends(get_db)):
    medicine = db.query(models.DBMedicine).filter(models.DBMedicine.id == medicine_id).first()
    if not medicine:
        raise HTTPException(status_code=404, detail="Medicine not found")
    return medicine

@app.post("/medicines", response_model=models.MedicineResponse, status_code=status.HTTP_201_CREATED)
def create_medicine(medicine: models.MedicineCreate, db: Session = Depends(get_db)):
    # Check unique name
    db_med = db.query(models.DBMedicine).filter(models.DBMedicine.name == medicine.name).first()
    if db_med:
        raise HTTPException(status_code=400, detail="Medicine with this name already exists")
    new_medicine = models.DBMedicine(**medicine.dict())
    db.add(new_medicine)
    db.commit()
    db.refresh(new_medicine)
    return new_medicine

@app.put("/medicines/{medicine_id}", response_model=models.MedicineResponse)
def update_medicine(medicine_id: int, medicine_update: models.MedicineUpdate, db: Session = Depends(get_db)):
    db_med = db.query(models.DBMedicine).filter(models.DBMedicine.id == medicine_id).first()
    if not db_med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    
    update_data = medicine_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_med, key, value)
        
    db.commit()
    db.refresh(db_med)
    return db_med

@app.delete("/medicines/{medicine_id}")
def delete_medicine(medicine_id: int, db: Session = Depends(get_db)):
    db_med = db.query(models.DBMedicine).filter(models.DBMedicine.id == medicine_id).first()
    if not db_med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    db.delete(db_med)
    db.commit()
    return {"message": "Medicine deleted successfully"}


# --- Pickup Endpoints ---

@app.get("/pickups", response_model=List[models.PickupResponse])
def get_pickups(db: Session = Depends(get_db)):
    return db.query(models.DBPickup).all()

@app.post("/pickups", response_model=models.PickupResponse, status_code=status.HTTP_201_CREATED)
def create_pickup(pickup: models.PickupCreate, db: Session = Depends(get_db)):
    # Verify medicine exists and check stock
    db_med = db.query(models.DBMedicine).filter(models.DBMedicine.id == pickup.medicine_id).first()
    if not db_med:
        raise HTTPException(status_code=404, detail="Medicine not found")
    if db_med.stock < pickup.quantity:
        raise HTTPException(status_code=400, detail="Insufficient medicine stock available")
    
    # Deduct stock
    db_med.stock -= pickup.quantity
    
    # Create pickup reservation
    new_pickup = models.DBPickup(
        medicine_id=pickup.medicine_id,
        patient_name=pickup.patient_name,
        quantity=pickup.quantity,
        pickup_time=pickup.pickup_time,
        status="PENDING"
    )
    db.add(new_pickup)
    db.commit()
    db.refresh(new_pickup)
    return new_pickup

@app.put("/pickups/{pickup_id}/status", response_model=models.PickupResponse)
def update_pickup_status(pickup_id: int, status: str, db: Session = Depends(get_db)):
    valid_statuses = ["PENDING", "COMPLETED", "CANCELLED"]
    status = status.upper()
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {valid_statuses}")
        
    db_pickup = db.query(models.DBPickup).filter(models.DBPickup.id == pickup_id).first()
    if not db_pickup:
        raise HTTPException(status_code=404, detail="Pickup reservation not found")
        
    # If transitioning from PENDING to CANCELLED, restore stock
    if db_pickup.status == "PENDING" and status == "CANCELLED":
        db_med = db.query(models.DBMedicine).filter(models.DBMedicine.id == db_pickup.medicine_id).first()
        if db_med:
            db_med.stock += db_pickup.quantity
            
    db_pickup.status = status
    db.commit()
    db.refresh(db_pickup)
    return db_pickup
