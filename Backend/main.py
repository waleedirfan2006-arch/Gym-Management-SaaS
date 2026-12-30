
from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session

from database import engine, Base, get_db

from models.member import Member
from models.plan import MembershipPlan
from models.membership import Membership
from models.payment import Payment

from schemas.member import MemberCreate, MemberResponse, MemberUpdate
from schemas.plan import PlanCreate, PlanResponse

app = FastAPI()

Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {"message": "Gym Management Backend is running"}


@app.get("/db-test")
def test_database():
    return {"database": "connected"}


# MEMBERS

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


@app.put("/members/{member_id}", response_model=MemberResponse)
def update_member(
    member_id: int,
    member: MemberUpdate,
    db: Session = Depends(get_db)
):
    existing_member = db.query(Member).filter(
        Member.id == member_id
    ).first()

    if not existing_member:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    update_data = member.model_dump(exclude_unset=True)

    if "phone_number" in update_data:
        duplicate = db.query(Member).filter(
            Member.phone_number == update_data["phone_number"],
            Member.id != member_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=400,
                detail="Phone number already registered"
            )

    for key, value in update_data.items():
        setattr(existing_member, key, value)

    db.commit()
    db.refresh(existing_member)

    return existing_member


@app.delete("/members/{member_id}")
def delete_member(member_id: int, db: Session = Depends(get_db)):

    member = db.query(Member).filter(
        Member.id == member_id
    ).first()

    if not member:
        raise HTTPException(
            status_code=404,
            detail="Member not found"
        )

    membership_exists = db.query(Membership).filter(
        Membership.member_id == member_id
    ).first()

    payment_exists = db.query(Payment).filter(
        Payment.member_id == member_id
    ).first()

    if membership_exists or payment_exists:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete member because membership or payment records exist"
        )

    db.delete(member)
    db.commit()

    return {"message": "Member deleted successfully"}


# MEMBERSHIP PLANS

@app.get("/plans", response_model=list[PlanResponse])
def get_plans(db: Session = Depends(get_db)):
    return db.query(MembershipPlan).filter(
        MembershipPlan.is_active == True
    ).all()


@app.post("/plans", response_model=PlanResponse)
def create_plan(plan: PlanCreate, db: Session = Depends(get_db)):

    existing_plan = db.query(MembershipPlan).filter(
        MembershipPlan.name == plan.name
    ).first()

    if existing_plan:
        raise HTTPException(
            status_code=400,
            detail="Plan already exists"
        )

    new_plan = MembershipPlan(**plan.model_dump())

    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)

    return new_plan
