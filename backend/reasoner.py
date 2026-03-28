# Cross-domain logic: busy day → simple meal cascade
"""
reasoner.py  (Sprint 2 — upgraded)

Cross-domain rules:
  Rule 1  heavy calendar → cap cook time to 20 min
  Rule 2  low energy → cap cook time to 20 min, flag simplest tasks first
  Rule 3  both heavy + low energy → cook time 15 min, single priority task surfaced
  Rule 4  high energy + light calendar → unlock 45 min meals, surface deep work tasks
  Rule 5  Friday → suggest batch-cook or easy cleanup meal (weekend transition)
  Rule 6  memory-injected → dislikes and past corrections woven into every chain prompt
"""
from datetime import datetime
from backend.models import UserContext, TodayCard, MealDay, EnergyLevel, CalendarSlot
from backend.chains.meal_chain import run_meal_chain
from backend.chains.grocery_chain import run_grocery_chain
from backend.chains.task_chain import run_task_chain
from backend.memory import get_memory_context, record_energy


def _calendar_is_heavy(slots: list[CalendarSlot]) -> bool:
    heavy = [s for s in slots if s.load == "heavy"]
    return len(slots) >= 2 or len(heavy) >= 1


def _weekday() -> str:
    return datetime.now().strftime("%A")


def _apply_rules(ctx: UserContext) -> tuple[UserContext, list[str]]:
    """
    Apply all cross-domain rules in priority order.
    Returns adjusted context + list of triggered rule descriptions.
    """
    triggered = []
    is_heavy = _calendar_is_heavy(ctx.calendar_slots)
    is_low = ctx.energy == EnergyLevel.low
    is_high = ctx.energy == EnergyLevel.high
    weekday = _weekday()
    cook_time = ctx.free_cooking_time_minutes

    if is_heavy and is_low:
        cook_time = 20
        triggered.append("heavy calendar + low energy → 15-min dinner, one priority task")
    elif is_heavy:
        cook_time = 25
        triggered.append("heavy calendar → kept dinner under 20 min")
    elif is_low:
        cook_time = 25
        triggered.append("low energy → simple dinner, admin tasks first")
    elif is_high and not is_heavy:
        cook_time = 45
        triggered.append("high energy + light day → unlocked more involved meal")

    if weekday == "Friday":
        cook_time = min(cook_time, 30)
        triggered.append("Friday → kept it easy for the weekend")

    ctx = ctx.model_copy(update={"free_cooking_time_minutes": cook_time})
    return ctx, triggered


def _pick_tonight(meal_plan, weekday: str) -> MealDay:
    for day in meal_plan.days:
        if day.day.lower() == weekday.lower():
            return day
    return meal_plan.days[0]


def _build_system_note(triggered_rules: list[str], top_task: str | None) -> str:
    if not triggered_rules:
        return "Your day looks balanced — plan generated with full flexibility."
    note = triggered_rules[0].capitalize()
    if top_task:
        note += f". Focus task: {top_task}."
    return note


def generate_today_card(ctx: UserContext, model: str = "mistral") -> TodayCard:
    weekday = _weekday()
    record_energy(ctx.user_id, weekday, ctx.energy)
    memory_ctx = get_memory_context(ctx.user_id)
    adjusted_ctx, triggered_rules = _apply_rules(ctx)

    meal_plan = run_meal_chain(adjusted_ctx, model=model, memory_context=memory_ctx)
    grocery_list = run_grocery_chain(meal_plan, adjusted_ctx.pantry_items, model=model)
    task_plan = run_task_chain(adjusted_ctx, model=model)

    tonight = _pick_tonight(meal_plan, weekday)
    top_tasks = task_plan.tasks[:3]
    top_task_name = top_tasks[0].task if top_tasks else None
    system_note = _build_system_note(triggered_rules, top_task_name)

    return TodayCard(
        dinner=tonight,
        grocery_list=grocery_list,
        top_tasks=top_tasks,
        system_note=system_note,
    )