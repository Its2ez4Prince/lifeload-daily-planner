# LangChain: tasks + calendar → reordered list
"""
chains/task_chain.py
Scores and reorders a raw task list based on energy + calendar load.
"""
import json
from pathlib import Path
from langchain_ollama import OllamaLLM
from langchain_core.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate
from backend.models import UserContext, TaskPlan

SYSTEM_PROMPT = Path(__file__).parent.parent / "prompts" / "task.txt"


def _build_user_message(ctx: UserContext) -> str:
    tasks_desc = "\n".join(f"  - {t}" for t in ctx.raw_tasks) if ctx.raw_tasks else "  - No tasks provided."
    calendar_desc = "Light day — mostly free." if not ctx.calendar_slots else \
        "\n".join(f"  - {s.time}: {s.label} ({s.load} load)" for s in ctx.calendar_slots)

    return f"""User's task list:
{tasks_desc}

Energy level today: {ctx.energy.value}
Workday ends: {ctx.work_day_end}

Calendar load today:
{calendar_desc}

Prioritise and schedule the tasks now."""


def run_task_chain(ctx: UserContext, model: str = "mistral") -> TaskPlan:
    llm = OllamaLLM(model=model, temperature=0.2, format="json")

    system_prompt = SYSTEM_PROMPT.read_text()
    prompt = ChatPromptTemplate.from_messages([
        SystemMessagePromptTemplate.from_template(system_prompt),
        HumanMessagePromptTemplate.from_template("{user_input}"),
    ])

    chain = prompt | llm
    raw = chain.invoke({"user_input": _build_user_message(ctx)})

    cleaned = raw.strip().removeprefix("```json").removesuffix("```").strip()
    data = json.loads(cleaned)
    return TaskPlan(**data)