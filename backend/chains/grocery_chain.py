"""
chains/grocery_chain.py
Takes the meal plan + pantry state → outputs what to buy.
"""
import json
from pathlib import Path
from langchain_ollama import OllamaLLM
from langchain_core.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate
from backend.models import MealPlan, GroceryList

SYSTEM_PROMPT = Path(__file__).parent.parent / "prompts" / "grocery.txt"


def _build_user_message(plan: MealPlan, pantry_items: list[str]) -> str:
    meals_desc = "\n".join(
        f"  - {d.meal}: {', '.join(d.ingredients)}"
        for d in plan.days
    )
    pantry_desc = ", ".join(pantry_items) if pantry_items else "Empty pantry."

    return f"""Meal plan for the week:
{meals_desc}

Pantry currently contains:
{pantry_desc}

Generate the grocery list now."""


def run_grocery_chain(plan: MealPlan, pantry_items: list[str], model: str = "mistral") -> GroceryList:
    llm = OllamaLLM(model=model, temperature=0.1, format="json")

    system_prompt = SYSTEM_PROMPT.read_text()
    prompt = ChatPromptTemplate.from_messages([
        SystemMessagePromptTemplate.from_template(system_prompt),
        HumanMessagePromptTemplate.from_template("{user_input}"),
    ])

    chain = prompt | llm
    raw = chain.invoke({"user_input": _build_user_message(plan, pantry_items)})

    cleaned = raw.strip().removeprefix("```json").removesuffix("```").strip()
    data = json.loads(cleaned)
    return GroceryList(**data)