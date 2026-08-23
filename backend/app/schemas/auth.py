# backend/app/schemas/auth.py

from pydantic import BaseModel, EmailStr, ConfigDict

class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: str = "inspector"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut