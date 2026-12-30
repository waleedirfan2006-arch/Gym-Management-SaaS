
from pydantic import BaseModel


class PlanCreate(BaseModel):
    name: str
    joining_fee: float
    monthly_gym_fee: float
    monthly_personal_training_fee: float = 0


class PlanResponse(BaseModel):
    id: int
    name: str
    joining_fee: float
    monthly_gym_fee: float
    monthly_personal_training_fee: float
    is_active: bool

    class Config:
        from_attributes = True

