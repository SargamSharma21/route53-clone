from fastapi import HTTPException


def validate_routing_config(
    policy: str,
    config: dict,
    identifier: str
):
    identifier = identifier.strip()

    def invalid(message):
        raise HTTPException(
            status_code=422,
            detail=message
        )

    def require_string(key):
        value = config.get(key)

        if not isinstance(value, str) or not value.strip():
            invalid(f"{key} is required")

    def require_integer(key, minimum, maximum):
        value = config.get(key)

        if type(value) is not int:
            invalid(f"{key} must be an integer")

        if not minimum <= value <= maximum:
            invalid(
                f"{key} must be between {minimum} and {maximum}"
            )

    if policy == "simple":
        if identifier:
            invalid("Simple routing does not require an identifier")

        if config:
            invalid("Simple routing does not require configuration")

        return

    if not identifier:
        invalid("Set identifier is required for advanced routing")

    if policy == "weighted":
        require_integer("weight", 0, 255)

    elif policy == "latency":
        require_string("region")

    elif policy == "failover":
        if config.get("role") not in ("primary", "secondary"):
            invalid("Failover role must be primary or secondary")

    elif policy == "geolocation":
        require_string("location")

    elif policy == "geoproximity":
        require_string("location")
        require_integer("bias", -99, 99)

    elif policy == "multivalue":
        if config:
            invalid("Multivalue routing requires no extra configuration")

    elif policy == "ip_based":
        require_string("cidr_collection")
        require_string("location")

    else:
        invalid("Unsupported routing policy")