"""
voice/intent_parser.py

Takes a raw voice transcript and returns a structured VoiceAction.

Three action types:
  pantry_update  — add/remove items from pantry
  task_update    — mark tasks done, add tasks, skip tasks
  chat           — everything else → route to chat chain

Uses the LLM to parse — handles messy real-world speech naturally.
"we also need, uh, tomatoes and maybe some onions" → ["tomatoes", "onions"]
"""
import json
from langchain_ollama import OllamaLLM
from pydantic import BaseModel
from typing import Literal


class VoiceAction(BaseModel):
    action_type: Literal["pantry_update", "task_update", "chat"]
    operation: str = ""         # "add", "remove", "complete", "skip", "query"
    items: list[str] = []       # pantry items or task names
    raw_text: str = ""          # original transcript — always preserved
    reply: str = ""             # what to speak back to the user


INTENT_SYSTEM_PROMPT = """You are a voice command parser for a life management assistant called LifeLoad.

Parse the user's spoken command and return a JSON object with this exact schema:
{
  "action_type": "pantry_update" | "task_update" | "chat",
  "operation": "add" | "remove" | "complete" | "skip" | "query" | "",
  "items": ["item1", "item2"],
  "reply": "short spoken confirmation, 1 sentence, warm and direct"
}

Rules:
- pantry_update: any mention of adding food items, removing items, "we have X", "we're out of X", "used the X"
- task_update: completing tasks ("done with X", "finished X"), skipping ("defer X", "not today"), adding new tasks
- chat: questions, requests for suggestions, anything not a direct state update
- items: extract all relevant nouns. Clean them up — "some tomatoes" → "tomatoes"
- reply: always confirm what you did. "Added tomatoes and milk to your list." Be brief.
- If multiple items mentioned, list all of them
- Output ONLY the JSON. No markdown fences. No explanation.

Examples:
Input: "add tomatoes and milk"
Output: {"action_type":"pantry_update","operation":"add","items":["tomatoes","milk"],"reply":"Added tomatoes and milk to your pantry."}

Input: "I finished writing the Q3 report"
Output: {"action_type":"task_update","operation":"complete","items":["write Q3 report"],"reply":"Marked the Q3 report as done."}

Input: "what should I cook tonight given what I have?"
Output: {"action_type":"chat","operation":"query","items":[],"reply":""}
"""


def parse_intent(
    transcript: str,
    model: str = "mistral",
) -> VoiceAction:
    """
    Parse a voice transcript into a structured VoiceAction.
    Falls back to chat action if parsing fails.
    """
    llm = OllamaLLM(model=model, temperature=0.1, format="json")

    from langchain.prompts import ChatPromptTemplate
    prompt = ChatPromptTemplate.from_messages([
        ("system", INTENT_SYSTEM_PROMPT),
        ("human", f'Parse this voice command: "{transcript}"'),
    ])

    chain = prompt | llm

    try:
        raw = chain.invoke({})
        cleaned = raw.strip().removeprefix("```json").removesuffix("```").strip()
        data = json.loads(cleaned)
        action = VoiceAction(**data, raw_text=transcript)
        return action
    except Exception:
        # Fallback: treat as chat if parsing fails
        return VoiceAction(
            action_type="chat",
            operation="query",
            items=[],
            raw_text=transcript,
            reply="",
        )
