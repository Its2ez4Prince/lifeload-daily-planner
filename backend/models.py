from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class EnergyLevel(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class CalendarSlot(BaseModel):
    time: str                        # e.g. "9am-11am"
    label: str                       # e.g. "back-to-back meetings"
    load: str = "medium"             # light / medium / heavy


class UserContext(BaseModel):
    """Everything the system needs to reason across all three domains."""
    # Identity
    user_id: str = "default"
    name: str = "there"

    # Daily state
    energy: EnergyLevel = EnergyLevel.medium
    calendar_slots: list[CalendarSlot] = []  # busy blocks for today/week
    free_cooking_time_minutes: int = 30      # derived from calendar load

    # Food domain
    pantry_items: list[str] = []             # plain text: ["chicken", "rice"]
    dietary_prefs: list[str] = []            # ["vegetarian", "no nuts"]
    servings: int = 2

    # Work domain
    raw_tasks: list[str] = []               # pasted task list, unordered
    work_day_end: str = "6pm"


class MealDay(BaseModel):
    day: str
    meal: str
    cook_time_minutes: int
    ingredients: list[str]
    why: str                                # one-line reason it fits this day


class MealPlan(BaseModel):
    days: list[MealDay]
    note: Optional[str] = None             # e.g. "kept Thursday light — 3 meetings"


class GroceryList(BaseModel):
    to_buy: list[str]
    already_have: list[str]
    note: Optional[str] = None


class ScoredTask(BaseModel):
    task: str
    priority: int                          # 1 = highest
    best_time: str                         # e.g. "morning — energy is high"
    reason: str


class TaskPlan(BaseModel):
    tasks: list[ScoredTask]
    note: Optional[str] = None


class TodayCard(BaseModel):
    """The unified output surfaced to the user — the MVP's core artifact."""
    dinner: MealDay
    grocery_list: GroceryList
    top_tasks: list[ScoredTask]            # top 3 only
    system_note: str                       # cross-domain insight e.g. "busy day → kept dinner under 20 min"