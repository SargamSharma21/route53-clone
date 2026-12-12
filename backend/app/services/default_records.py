from sqlalchemy.orm import Session

from app.models.dns_record import DNSRecord
from app.models.hosted_zone import HostedZone


def create_default_records(
    db: Session,
    zone: HostedZone
):
    nameservers = [
        "ns-101.example.net.",
        "ns-202.example.net.",
        "ns-303.example.net.",
        "ns-404.example.net."
    ]

    ns_record = DNSRecord(
        zone_id=zone.id,
        name=zone.domain_name,
        record_type="NS",
        values=nameservers,
        ttl=172800,
        routing_policy="simple",
        is_default=True
    )

    soa_record = DNSRecord(
        zone_id=zone.id,
        name=zone.domain_name,
        record_type="SOA",
        values=[
            f"{nameservers[0]} "
            "hostmaster.example.net. "
            "1 7200 900 1209600 86400"
        ],
        ttl=900,
        routing_policy="simple",
        is_default=True
    )

    db.add_all([ns_record, soa_record])