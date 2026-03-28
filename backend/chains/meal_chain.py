"""
chains/meal_chain.py
Generates a 5-day meal plan from user context.
Uses Ollama (Mistral 7B) via LangChain, returns a validated MealPlan.
"""
import json
from pathlib import Path
from langchain_ollama import OllamaLLM
from langchain_core.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate
from backend.models import UserContext, MealPlan

SYSTEM_PROMPT = Path(__file__).parent.parent / "prompts" / "meal.txt"


def _build_user_message(ctx: UserContext) -> str:
    calendar_desc = "No busy slots — relatively free week." if not ctx.calendar_slots else \
        "\n".join(f"  - {s.time}: {s.label} ({s.load} load)" for s in ctx.calendar_slots)

    pantry_desc = ", ".join(ctx.pantry_items) if ctx.pantry_items else "Nothing noted — assume minimal pantry."
    prefs_desc = ", ".join(ctx.dietary_prefs) if ctx.dietary_prefs else "No restrictions."

    return f"""User context:
- Name: {ctx.name}
- Energy today: {ctx.energy.value}
- Servings needed: {ctx.servings}
- Dietary preferences: {prefs_desc}
- Available cooking time: up to {ctx.free_cooking_time_minutes} minutes

Calendar this week:
{calendar_desc}

Pantry items available:
{pantry_desc}

Generate the 5-day meal plan now."""


def run_meal_chain(ctx: UserContext, model: str = "mistral", memory_context: str = "") -> MealPlan:
    llm = OllamaLLM(model=model, temperature=0.3, format="json")

    system_prompt = SYSTEM_PROMPT.read_text()
    if memory_context:
        system_prompt += f"\n\nUser memory (apply these always):\n{memory_context}"
    prompt = ChatPromptTemplate.from_messages([
        SystemMessagePromptTemplate.from_template(system_prompt),
        HumanMessagePromptTemplate.from_template("{user_input}"),
    ])

    chain = prompt | llm

    raw = chain.invoke({"user_input": _build_user_message(ctx)})

    # LLM sometimes wraps in ```json ... ``` — strip defensively
    cleaned = raw.strip().removeprefix("```json").removesuffix("```").strip()
    data = json.loads(cleaned)
    return MealPlan(**data)