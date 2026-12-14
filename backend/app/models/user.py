

from sqlalchemy import (
    Column,
    Integer,
    String,
    Boolean,
    Enum,
    TIMESTAMP,
    text
)
from app.database.connection import Base


class User(Base):
    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    full_name = Column(String(100), nullable=False)

    email = Column(
        String(255),
        unique=True,
        nullable=False
    )

    password_hash = Column(String(255), nullable=False)

    role = Column(
        Enum("patient", "doctor", "admin"),
        nullable=False,
        server_default="patient"
    )

    is_active = Column(
        Boolean,
        server_default=text("1")
    )

    created_at = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )

    updated_at = Column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"),
        server_onupdate=text("CURRENT_TIMESTAMP")
    )
