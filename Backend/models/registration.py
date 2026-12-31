
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.sql import func
from database import Base


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String(100), nullable=False)
    phone = Column(String(20), nullable=False)
    email = Column(String(100), nullable=True)

    plan_id = Column(
        Integer,
        ForeignKey("membership_plans.id"),
        nullable=False
    )

    payment_method = Column(String(20), nullable=False)

    payment_screenshot_url = Column(String(255), nullable=True)

    status = Column(String(20), default="pending", nullable=False)

    submitted_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    reviewed_at = Column(DateTime(timezone=True), nullable=True)

    rejection_reason = Column(String(500), nullable=True)
