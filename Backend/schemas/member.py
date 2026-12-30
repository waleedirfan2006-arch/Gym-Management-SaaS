from datetime import date
from pydantic import BaseModel
from typing import Optional


class MemberCreate(BaseModel):
    full_name: str
    phone_number: str
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None
    plan_id: int
    joining_date: Optional[date] = None


class MemberResponse(BaseModel):
    id: int
    full_name: str
    phone_number: str
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None

    plan_id: int
    joining_date: date
    expiry_date: date
    payment_status: str
    membership_status: str


class MemberUpdate(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None