
from datetime import date
from dateutil.relativedelta import relativedelta

from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base, get_db

from models.member import Member
from models.plan import MembershipPlan
from models.membership import Membership
from models.payment import Payment

from schemas.member import MemberCreate, MemberResponse, MemberUpdate
from schemas.plan import PlanCreate, PlanResponse


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)


@app.get("/")
def home():
    return {"message": "Gym Management Backend is running"}


@app.get("/db-test")
def test_database():
    return {"database": "connected"}


# MEMBERS

@app.post("/members")
def create_member(member: MemberCreate, db: Session = Depends(get_db)):

    existing_member = db.query(Member).filter(
        Member.phone_number == member.phone_number
    ).first()

    if existing_member:
        raise HTTPException(
            status_code=400,
            detail="Phone number already registered"
        )

    plan = db.query(MembershipPlan).filter(
        MembershipPlan.id == member.plan_id,
        MembershipPlan.is_active == True
    ).first()

    if not plan:
        raise HTTPException(
            status_code=404,
            detail="Membership plan not found"
        )

    joining_date = member.joining_date or date.today()
    expiry_date = joining_date + relativedelta(months=1)

    new_member = Member(
        full_name=member.full_name,
        phone_number=member.phone_number,
        email=member.email,
        gender=member.gender,
        emergency_contact=member.emergency_contact
    )

    db.add(new_member)
    db.flush()

    new_membership = Membership(
        member_id=new_member.id,
        plan_id=member.plan_id,
        start_date=joining_date,
        expiry_date=expiry_date,
        status="Active"
    )

    db.add(new_membership)
    db.commit()
    db.refresh(new_member)

    return {
        "id": new_member.id,
        "full_name": new_member.full_name,
        "phone_number": new_member.phone_number,
        "email": new_member.email,
        "gender": new_member.gender,
        "emergency_contact": new_member.emergency_contact,
        "plan_id": member.plan_id,
        "joining_date": joining_date,
        "expiry_date": expiry_date,
        "payment_status": "pending",
        "membership_status": "active"
    }


@app.get("/members", response_model=list[MemberResponse])
def get_members(db: Session = Depends(get_db)):

    members = db.query(Member).all()
    result = []

    for member in members:

        membership = db.query(Membership).filter(
            Membership.member_id == member.id
        ).order_by(Membership.id.desc()).first()

        if not membership:
            continue

        payment = db.query(Payment).filter(
            Payment.member_id == member.id
        ).order_by(Payment.id.desc()).first()

        result.append({
            "id": member.id,
            "full_name": member.full_name,
            "phone_number": member.phone_number,
            "email": member.email,
            "gender": member.gender,
            "emergency_contact": member.emergency_contact,
            "plan_id": membership.plan_id,
            "joining_date": membership.start_date,
            "expiry_date": membership.expiry_date,
            "payment_status": payment.status.lower() if payment else "pending",
            "membership_status": membership.status.lower()
        })

    return result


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

    membership = db.query(Membership).filter(
        Membership.member_id == member_id
    ).order_by(Membership.id.desc()).first()

    if not membership:
        raise HTTPException(
            status_code=404,
            detail="Membership record not found"
        )

    payment = db.query(Payment).filter(
        Payment.member_id == member_id
    ).order_by(Payment.id.desc()).first()

    return {
        "id": existing_member.id,
        "full_name": existing_member.full_name,
        "phone_number": existing_member.phone_number,
        "email": existing_member.email,
        "gender": existing_member.gender,
        "emergency_contact": existing_member.emergency_contact,
        "plan_id": membership.plan_id,
        "joining_date": membership.start_date,
        "expiry_date": membership.expiry_date,
        "payment_status": payment.status.lower() if payment else "pending",
        "membership_status": membership.status.lower()
    }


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
    