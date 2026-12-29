from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "PLANORA"
    environment: str = "development"
    database_url: str = "sqlite:///./planora_dev.db"
    secret_key: str = "development-only-change-me"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
