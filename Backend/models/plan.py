
from sqlalchemy import Column, Integer, String, Numeric, Boolean
from database import Base


class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)

    joining_fee = Column(Numeric(10, 2), nullable=False)
    monthly_gym_fee = Column(Numeric(10, 2), nullable=False)

    monthly_personal_training_fee = Column(
        Numeric(10, 2), default=0, nullable=False
    )

    is_active = Column(Boolean, default=True, nullable=False)
