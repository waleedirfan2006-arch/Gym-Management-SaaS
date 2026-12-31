
from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict


class RegistrationCreate(BaseModel):
    full_name: str
    phone: str
    email: Optional[str] = None
    plan_id: int
    payment_method: Literal["cash", "jazzcash"]


class RegistrationReject(BaseModel):
    reason: Optional[str] = None


class RegistrationResponse(BaseModel):
    id: int
    full_name: str
    phone: str
    email: Optional[str] = None
    plan_id: int
    payment_method: str
    payment_screenshot_url: Optional[str] = None
    status: str
    submitted_at: datetime
    reviewed_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
