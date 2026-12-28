from sqlalchemy import Column, Integer, String, Numeric
from database import Base


class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)

    joining_fee = Column(Numeric(10, 2), nullable=False)
    monthly_fee = Column(Numeric(10, 2), nullable=False)

    cardio_fee = Column(Numeric(10, 2), default=0)
    personal_training_fee = Column(Numeric(10, 2), default=0)