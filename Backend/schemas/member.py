from pydantic import BaseModel
from typing import Optional


class MemberCreate(BaseModel):
    full_name: str
    phone_number: str
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None


class MemberResponse(BaseModel):
    id: int
    full_name: str
    phone_number: str
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None

    class Config:
        from_attributes = True
class MemberUpdate(BaseModel):
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[str] = None
    gender: Optional[str] = None
    emergency_contact: Optional[str] = None