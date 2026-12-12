import ipaddress
import re

from fastapi import HTTPException

# Validate Domain names
def is_valid_domain(name: str) -> bool:
    name = name.rstrip(".")

    if not name or len(name) > 253:
        return False

    pattern = r"^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$"

    return all(
        re.fullmatch(pattern, label, re.IGNORECASE)
        for label in name.split(".")
    )



# Normalised record names
def normalize_record_name(name: str, domain: str) -> str:
    name = name.strip().lower().rstrip(".")
    domain = domain.lower().rstrip(".")

    if not name or name == "@":
        return domain

    if name == domain or name.endswith("." + domain):
        full_name = name
    else:
        full_name = f"{name}.{domain}"

    labels = full_name.split(".")

    pattern = r"^[a-z0-9_](?:[a-z0-9_-]{0,61}[a-z0-9_])?$"

    if len(full_name) > 253 or not all(
        (label == "*" and i == 0)
        or re.fullmatch(pattern, label)
        for i, label in enumerate(labels)
    ):
        raise HTTPException(
            status_code=422,
            detail="Invalid record name"
        )

    return full_name


# Validate record values
def validate_record_values(
    record_type: str,
    values: list[str]
) -> list[str]:

    cleaned_values = []

    if record_type == "CNAME" and len(values) != 1:
        raise HTTPException(
            status_code=422,
            detail="CNAME must contain exactly one value"
        )

    for value in values:
        value = value.strip()

        try:
            if not value:
                raise ValueError("Value cannot be empty")

            if record_type == "A":
                ipaddress.IPv4Address(value)

            elif record_type == "AAAA":
                ipaddress.IPv6Address(value)

            elif record_type in ("CNAME", "NS", "PTR"):
                if not is_valid_domain(value):
                    raise ValueError("Invalid target domain")

            elif record_type == "MX":
                parts = value.split()

                if len(parts) != 2:
                    raise ValueError(
                        "MX requires priority and mail server"
                    )

                priority = int(parts[0])

                if not 0 <= priority <= 65535:
                    raise ValueError("Invalid MX priority")

                if not is_valid_domain(parts[1]):
                    raise ValueError("Invalid mail server")

            elif record_type == "SRV":
                parts = value.split()

                if len(parts) != 4:
                    raise ValueError(
                        "SRV requires priority, weight, port and target"
                    )

                for part in parts[:3]:
                    if not 0 <= int(part) <= 65535:
                        raise ValueError("Invalid SRV numeric value")

                if parts[3] != "." and not is_valid_domain(parts[3]):
                    raise ValueError("Invalid SRV target")

            elif record_type == "CAA":
                parts = value.split(maxsplit=2)

                if len(parts) != 3:
                    raise ValueError(
                        "CAA requires flag, tag and value"
                    )

                if not 0 <= int(parts[0]) <= 255:
                    raise ValueError("Invalid CAA flag")

                if not re.fullmatch(r"[a-zA-Z0-9]+", parts[1]):
                    raise ValueError("Invalid CAA tag")

                if not (
                    len(parts[2]) >= 2
                    and parts[2].startswith('"')
                    and parts[2].endswith('"')
                ):
                    raise ValueError("CAA value must be quoted")

            elif record_type == "TXT":
                if len(value.encode("utf-8")) > 4000:
                    raise ValueError("TXT value is too long")

            cleaned_values.append(value)

        except ValueError as error:
            raise HTTPException(
                status_code=422,
                detail=f"Invalid {record_type} value: {error}"
            )

    return list(dict.fromkeys(cleaned_values))