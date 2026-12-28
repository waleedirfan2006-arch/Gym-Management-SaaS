from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey
from sqlalchemy.sql import func
from database import Base


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)

    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)

    amount = Column(Numeric(10, 2), nullable=False)
    payment_method = Column(String(20), nullable=False)

    transaction_name = Column(String(100), nullable=True)
    screenshot_url = Column(String(255), nullable=True)

    status = Column(String(20), default="Pending")

    created_at = Column(DateTime(timezone=True), server_default=func.now())