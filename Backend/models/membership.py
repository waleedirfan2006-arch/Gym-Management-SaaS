from sqlalchemy import Column, Integer, String, Date, ForeignKey
from database import Base


class Membership(Base):
    __tablename__ = "memberships"

    id = Column(Integer, primary_key=True, index=True)

    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    plan_id = Column(Integer, ForeignKey("membership_plans.id"), nullable=False)

    start_date = Column(Date, nullable=False)
    expiry_date = Column(Date, nullable=False)

    status = Column(String(20), default="Active")