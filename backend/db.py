# SQLite via SQLModel, 4 tables only
"""
db.py
Minimal SQLite persistence via SQLModel.
4 tables only: users, context_snapshots, today_cards, corrections.
"""
from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field, create_engine, Session, select
import json

DATABASE_URL = "sqlite:///./lifeload.db"
engine = create_engine(DATABASE_URL, echo=False)


class UserRecord(SQLModel, table=True):
    __tablename__ = "users"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True, unique=True)
    name: str
    dietary_prefs: str = "[]"           # JSON list
    created_at: datetime = Field(default_factory=datetime.utcnow)


class ContextSnapshot(SQLModel, table=True):
    __tablename__ = "context_snapshots"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    energy: str
    pantry_items: str = "[]"           # JSON list
    raw_tasks: str = "[]"              # JSON list
    calendar_slots: str = "[]"         # JSON list
    created_at: datetime = Field(default_factory=datetime.utcnow)


class TodayCardRecord(SQLModel, table=True):
    __tablename__ = "today_cards"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    card_json: str                     # full TodayCard as JSON
    created_at: datetime = Field(default_factory=datetime.utcnow)


class Correction(SQLModel, table=True):
    __tablename__ = "corrections"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(index=True)
    domain: str                        # "meal" | "grocery" | "task"
    original: str                      # what the system suggested
    correction: str                    # what the user said instead
    created_at: datetime = Field(default_factory=datetime.utcnow)


def init_db():
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session


def save_today_card(user_id: str, card_json: str, session: Session):
    record = TodayCardRecord(user_id=user_id, card_json=card_json)
    session.add(record)
    session.commit()


def save_correction(user_id: str, domain: str, original: str, correction: str, session: Session):
    record = Correction(
        user_id=user_id,
        domain=domain,
        original=original,
        correction=correction,
    )
    session.add(record)
    session.commit()


def get_corrections(user_id: str, session: Session) -> list[Correction]:
    return session.exec(select(Correction).where(Correction.user_id == user_id)).all()