import os

SESSION_COOKIE_NAME = "route53_session"
SESSION_DURATION_HOURS = 24

COOKIE_SECURE = (
    os.getenv("APP_ENV", "development") == "production"
)

DEMO_ACCOUNTS = {
    "demo@example.com": {
        "password": "Demo1234",
        "display_name": "Demo User"
    },
    "tester@example.com": {
        "password": "Test1234",
        "display_name": "Test User"
    }
}

ALLOWED_ORIGINS = {
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:8000,http://127.0.0.1:8000"
    ).split(",")
    if origin.strip()
}