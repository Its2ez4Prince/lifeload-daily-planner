#!/usr/bin/env python3
"""
test_chains.py
Smoke test: runs the full pipeline end-to-end against a local Ollama instance.
Run with: python test_chains.py

Requires Ollama running locally: ollama serve && ollama pull mistral
"""
import json
from backend.models import UserContext, CalendarSlot, EnergyLevel
from backend.reasoner import generate_today_card


def main():
    # Simulate a heavy Tuesday — the core thesis scenario
    ctx = UserContext(
        user_id="user123",
        name="Prince",
        energy=EnergyLevel.low,
        calendar_slots=[
            CalendarSlot(time="10am-10:30am", label="Team standup", load="light"),
            CalendarSlot(time="11am-12pm", label="Client presentation prep", load="heavy"),
            CalendarSlot(time="2pm-4pm", label="Back-to-back reviews", load="heavy"),
        ],
        free_cooking_time_minutes=30,   # will be overridden to 20 by reasoner
        pantry_items=["onions", "garlic", "mustard oil", "maggi", "tomatoes", "eggs", "rice","Dal","potatoes"],
        dietary_prefs=["no meat on weekdays"],
        servings=1,
        raw_tasks=[
            "Reply to client about deliverable timeline",
            "Finish Q3 report first draft",
            "Review Plan from Pravin",
            "Update project tracker",
            "Send invoice to Sumesh",
        ],
        work_day_end="6pm",
    )

    print("Running LifeLoad pipeline...\n")
    print(f"  Energy: {ctx.energy.value}")
    print(f"  Calendar slots: {len(ctx.calendar_slots)} (2 heavy)")
    print(f"  Tasks: {len(ctx.raw_tasks)}")
    print(f"  Pantry items: {len(ctx.pantry_items)}")
    print()

    card = generate_today_card(ctx, model="mistral")

    print("=" * 60)
    print("TODAY CARD")
    print("=" * 60)
    print(f"\nSystem note: {card.system_note}")
    print(f"\nDinner tonight: {card.dinner.meal}")
    print(f"  Cook time: {card.dinner.cook_time_minutes} min")
    print(f"  Why: {card.dinner.why}")

    print(f"\nGrocery list ({len(card.grocery_list.to_buy)} items to buy):")
    for item in card.grocery_list.to_buy:
        print(f"  - {item}")
    if card.grocery_list.already_have:
        print(f"  Already have: {', '.join(card.grocery_list.already_have[:4])}...")

    print(f"\nTop tasks:")
    for t in card.top_tasks:
        print(f"  {t.priority}. {t.task}")
        print(f"     When: {t.best_time}")
        print(f"     Why: {t.reason}")

    print("\n" + "=" * 60)
    print("Full JSON output:")
    print(card.model_dump_json(indent=2))


if __name__ == "__main__":
    main()