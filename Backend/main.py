from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session

from database import engine, Base, get_db

from models.member import Member
from models.plan import MembershipPlan
from models.membership import Membership
from models.payment import Payment

from schemas.member import MemberCreate, MemberResponse
app = FastAPI()

Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {"message": "Gym Management Backend is running"}


@app.get("/db-test")
def test_database():
    return {"database": "connected"}
@app.post("/members", response_model=MemberResponse)
def create_member(member: MemberCreate, db: Session = Depends(get_db)):

    existing_member = db.query(Member).filter(
        Member.phone_number == member.phone_number
    ).first()

    if existing_member:
        raise HTTPException(
            status_code=400,
            detail="Phone number already registered"
        )

    new_member = Member(**member.model_dump())

    db.add(new_member)
    db.commit()
    db.refresh(new_member)

    return new_member


@app.get("/members", response_model=list[MemberResponse])
def get_members(db: Session = Depends(get_db)):
    return db.query(Member).all()