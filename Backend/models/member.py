from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.sql import func
from database import Base


class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    phone_number = Column(String(20), unique=True, nullable=False)
    email = Column(String(100), nullable=True)
    gender = Column(String(20), nullable=True)
    emergency_contact = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())