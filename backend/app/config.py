from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application configuration settings."""
    
    # Database
    database_url: str = "sqlite+aiosqlite:///./dhan.db"
    
    # API
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    api_reload: bool = True
    
    # Financial
    default_currency: str = "INR"
    financial_year_start_month: int = 4
    financial_year_start_day: int = 1
    
    # CORS
    frontend_url: str = "http://localhost:3000"
    
    # Application
    app_name: str = "Dhan Personal Wealth Tracker"
    debug: bool = True
    
    class Config:
        env_file = ".env"
        case_sensitive = False
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
