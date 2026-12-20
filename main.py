import json
from pathlib import Path
from typing import Literal
import psycopg
from psycopg.types.json import Jsonb
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, ConfigDict
from starlette.middleware.trustedhost import TrustedHostMiddleware


class Flow(BaseModel):
    event: int = Field(ge=0)
    peer: str
    protocol: str
    sent: int = Field(ge=0)
    received: int = Field(ge=0)


class Scenario(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(pattern=r'^[a-z0-9-]+$')
    name: str
    difficulty: Literal["Easy", "Medium", "Hard"]
    xp: int = Field(gt=0, le=5000)
    brief: str
    host: str
    flows: list[Flow] = Field(default_factory=list)
    events: list[tuple[str, str, str]] = Field(min_length=3)
    evidence: set[int] = Field(min_length=1)
    technique: str = Field(pattern=r'^T[0-9]{4}(\.[0-9]{3})?$')
    label: str
    question: str
    answer: str
    actions: list[str] = Field(min_length=3)
    correct: int = Field(ge=0)
    explanation: str
    interview: tuple[str, str]


cases = {}
for path in sorted(Path("scenarios").glob("*.json")):
    c = Scenario.model_validate_json(path.read_text(encoding="utf-8"))
    if any(f.event >= len(c.events) for f in c.flows):
        raise ValueError(f"Invalid network event in {path}")
    if c.id in cases or c.correct >= len(c.actions) or not c.evidence <= set(range(len(c.events))):
        raise ValueError(f"Invalid references or duplicate id in {path}")
    cases[c.id] = c

app = FastAPI()
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])


def db():
    return psycopg.connect("host=db user=postgres dbname=quest")


with db() as conn:
    conn.execute("""CREATE TABLE IF NOT EXISTS attempts (
        id bigserial PRIMARY KEY, created timestamptz DEFAULT now(),
        mission text, score int, earned int, detail jsonb)""")


@app.get("/api/state")
def state():
    with db() as conn:
        reports = [dict(row[0], id=row[1], created=row[2], mission=row[3], score=row[4], earned=row[5])
                   for row in conn.execute("SELECT detail,id,created,mission,score,earned FROM attempts ORDER BY id DESC")]
    return dict(missions=[m.model_dump(exclude={"correct","evidence","answer","explanation","technique","label"})
                          for m in cases.values()],
                techniques=dict(sorted((m.technique, m.label) for m in cases.values())),
                reports=reports)


class Report(BaseModel):
    evidence: set[int]
    technique: str = Field(max_length=12)
    answer: str = Field(min_length=1, max_length=200)
    action: int
    summary: str = Field(min_length=20, max_length=3000)


@app.post("/api/reports/{mission}")
def grade(mission: str, r: Report):
    c = cases.get(mission)
    if not c:
        raise HTTPException(404)
    if (r.technique not in {m.technique for m in cases.values()} or
            not r.evidence <= set(range(len(c.events))) or not 0 <= r.action < len(c.actions)
            or len(r.summary.strip()) < 20 or not r.answer.strip()):
        raise HTTPException(422, "Check report fields")
    points = {
        "Evidence": round(40 * len(r.evidence & c.evidence) / len(r.evidence | c.evidence)),
        "Finding": 20 * (r.answer.strip().casefold() == c.answer.casefold()),
        "ATT&CK": 20 * (r.technique == c.technique),
        "Response": 20 * (r.action == c.correct)
    }
    score = sum(points.values())
    detail = dict(r.model_dump(mode="json"), points=points, expected=sorted(c.evidence),
                  finding=c.answer, mapping=c.technique, response=c.actions[c.correct],
                  reason=c.explanation, name=c.name, selected=c.actions[r.action],
                  logs=[c.events[i] for i in sorted(r.evidence)], question=c.question)
    with db() as conn:
        conn.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (mission,))
        old = conn.execute("SELECT coalesce(sum(earned),0) FROM attempts WHERE mission=%s", (mission,)).fetchone()[0]
        earned = max(0, round(c.xp * score / 100) - old) if score >= 70 else 0
        key = conn.execute("""INSERT INTO attempts(mission,score,earned,detail)
                            VALUES (%s,%s,%s,%s) RETURNING id""",
                           (mission, score, earned, Jsonb(detail))).fetchone()[0]
    return {"id": key}


app.mount("/", StaticFiles(directory="static", html=True), name="ui")
