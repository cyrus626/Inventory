from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "Inventory Management System"
    database_url: str = "sqlite:///./inventory.db"
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    
    first_admin_name: str = "Administrator"
    first_admin_email: str | None = None
    first_admin_password: str | None = None

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()