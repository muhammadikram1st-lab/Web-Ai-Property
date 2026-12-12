import os
from pydantic import BaseModel

class Settings(BaseModel):
    APP_NAME: str = "AI Property Jakarta - Valuation Engine"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = True
    PORT: int = int(os.getenv("PORT", "8001"))
    HOST: str = os.getenv("HOST", "0.0.0.0")
    MODELS_DIR: str = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models")

settings = Settings()
