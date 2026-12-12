import os

SESSION_COOKIE_NAME = "route53_session"
SESSION_DURATION_HOURS = 24

APP_ENV = os.getenv("APP_ENV", "development")

IS_PRODUCTION = APP_ENV == "production"

COOKIE_SECURE = IS_PRODUCTION

DEMO_ACCOUNTS = {
    "demo@example.com": {
        "password_hash": "$argon2id$v=19$m=65536,t=3,p=4$J5ndtY8ewWzG/gLlVFUBfg$CqCrKoAIVulyUiNeyr42hCKeeaWXCdkNL6xnr0Zp2QQ",
        "display_name": "Demo User"
    },
    "tester@example.com": {
        "password_hash": "$argon2id$v=19$m=65536,t=3,p=4$/+jxCDDwhSdlW35FckGdEg$Yxt1eaR6hV+RJRcy0SDtcnAqjpwm0t6FoxI38EEAk5U",
        "display_name": "Test User"
    }
}

DUMMY_PASSWORD_HASH = (
    "$argon2id$v=19$m=65536,t=3,p=4$FzkBdajniSGURPpPM3uOqw$r6NZ7IFa3WvB2aKPX0UePds1rJiTovf/T/hDgaFPXXo"
)

ALLOWED_ORIGINS = {
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:8000,http://127.0.0.1:8000"
    ).split(",")
    if origin.strip()
}

if IS_PRODUCTION:
    if not os.getenv("ALLOWED_ORIGINS", "").strip():
        raise RuntimeError(
            "ALLOWED_ORIGINS must be configured in production"
        )

    if not ALLOWED_ORIGINS:
        raise RuntimeError(
            "At least one allowed origin is required"
        )