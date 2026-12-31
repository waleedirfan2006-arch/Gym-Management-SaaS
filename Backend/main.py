
from datetime import date, datetime, timezone
from dateutil.relativedelta import relativedelta
import uuid
from pathlib import Path

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    UploadFile,
    File
)
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base, get_db

from models.member import Member
from models.plan import MembershipPlan
from models.membership import Membership
from models.payment import Payment
from models.registration import Registration

from schemas.member import MemberCreate, MemberResponse, MemberUpdate
from schemas.plan import PlanCreate, PlanResponse
from schemas.registration import (
    RegistrationCreate,
    RegistrationReject,
    RegistrationResponse
)


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

# PAYMENT SCREENSHOT STORAGE

UPLOAD_DIR = Path("uploads/payment_screenshots")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

app.mount(
    "/uploads",
    StaticFiles(directory="uploads"),
    name="uploads"
)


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

    try:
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

    except Exception:
        db.rollback()
        raise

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


# REGISTRATIONS

@app.post(
    "/registrations",
    response_model=RegistrationResponse,
    status_code=201
)
def create_registration(
    registration: RegistrationCreate,
    db: Session = Depends(get_db)
):

    existing_member = db.query(Member).filter(
        Member.phone_number == registration.phone
    ).first()

    if existing_member:
        raise HTTPException(
            status_code=400,
            detail="This phone number already belongs to a registered member."
        )

    existing_pending = db.query(Registration).filter(
        Registration.phone == registration.phone,
        Registration.status == "pending"
    ).first()

    if existing_pending:
        raise HTTPException(
            status_code=400,
            detail="A pending registration already exists for this phone number."
        )

    plan = db.query(MembershipPlan).filter(
        MembershipPlan.id == registration.plan_id,
        MembershipPlan.is_active == True
    ).first()

    if not plan:
        raise HTTPException(
            status_code=404,
            detail="Selected membership plan was not found."
        )

    new_registration = Registration(
        full_name=registration.full_name.strip(),
        phone=registration.phone.strip(),
        email=registration.email.strip() if registration.email else None,
        plan_id=registration.plan_id,
        payment_method=registration.payment_method,
        payment_screenshot_url=None,
        status="pending"
    )

    try:
        db.add(new_registration)
        db.commit()
        db.refresh(new_registration)

    except Exception:
        db.rollback()
        raise

    return new_registration


# UPLOAD JAZZCASH PAYMENT SCREENSHOT

@app.post(
    "/registrations/{registration_id}/payment-screenshot",
    response_model=RegistrationResponse
)
def upload_payment_screenshot(
    registration_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):

    registration = db.query(Registration).filter(
        Registration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=404,
            detail="Registration request not found."
        )

    if registration.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Screenshot can only be uploaded for pending registrations."
        )

    if registration.payment_method != "jazzcash":
        raise HTTPException(
            status_code=400,
            detail="Screenshots are only required for JazzCash payments."
        )

    allowed_types = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
    }

    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WebP images are allowed."
        )

    contents = file.file.read()

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must not exceed 5 MB."
        )

    filename = f"{uuid.uuid4().hex}{allowed_types[file.content_type]}"
    file_path = UPLOAD_DIR / filename

    try:
        with open(file_path, "wb") as buffer:
            buffer.write(contents)

        registration.payment_screenshot_url = (
            f"/uploads/payment_screenshots/{filename}"
        )

        db.commit()
        db.refresh(registration)

    except Exception:
        db.rollback()

        if file_path.exists():
            file_path.unlink()

        raise

    finally:
        file.file.close()

    return registration


@app.get(
    "/registrations",
    response_model=list[RegistrationResponse]
)
def get_registrations(db: Session = Depends(get_db)):

    return db.query(Registration).order_by(
        Registration.submitted_at.desc()
    ).all()


@app.post(
    "/registrations/{registration_id}/approve",
    response_model=RegistrationResponse
)
def approve_registration(
    registration_id: int,
    db: Session = Depends(get_db)
):

    registration = db.query(Registration).filter(
        Registration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=404,
            detail="Registration request not found."
        )

    if registration.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending registrations can be approved."
        )

    if (
        registration.payment_method == "jazzcash"
        and not registration.payment_screenshot_url
    ):
        raise HTTPException(
            status_code=400,
            detail="JazzCash payment screenshot must be uploaded before approval."
        )

    existing_member = db.query(Member).filter(
        Member.phone_number == registration.phone
    ).first()

    if existing_member:
        raise HTTPException(
            status_code=400,
            detail="A member with this phone number already exists."
        )

    plan = db.query(MembershipPlan).filter(
        MembershipPlan.id == registration.plan_id,
        MembershipPlan.is_active == True
    ).first()

    if not plan:
        raise HTTPException(
            status_code=404,
            detail="The selected membership plan is no longer active."
        )

    joining_date = date.today()
    expiry_date = joining_date + relativedelta(months=1)

    try:
        new_member = Member(
            full_name=registration.full_name,
            phone_number=registration.phone,
            email=registration.email
        )

        db.add(new_member)
        db.flush()

        new_membership = Membership(
            member_id=new_member.id,
            plan_id=registration.plan_id,
            start_date=joining_date,
            expiry_date=expiry_date,
            status="Active"
        )

        db.add(new_membership)

        registration.status = "approved"
        registration.reviewed_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(registration)

    except Exception:
        db.rollback()
        raise

    return registration


@app.post(
    "/registrations/{registration_id}/reject",
    response_model=RegistrationResponse
)
def reject_registration(
    registration_id: int,
    rejection: RegistrationReject,
    db: Session = Depends(get_db)
):

    registration = db.query(Registration).filter(
        Registration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=404,
            detail="Registration request not found."
        )

    if registration.status != "pending":
        raise HTTPException(
            status_code=400,
            detail="Only pending registrations can be rejected."
        )

    registration.status = "rejected"
    registration.reviewed_at = datetime.now(timezone.utc)
    registration.rejection_reason = rejection.reason

    db.commit()
    db.refresh(registration)

    return registration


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
