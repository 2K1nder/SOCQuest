# SOCQuest

[![CI](https://github.com/2K1nder/SOCQuest/actions/workflows/ci.yml/badge.svg)](https://github.com/2K1nder/SOCQuest/actions/workflows/ci.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-8b5cf6)](LICENSE)

Practice a security operations center shift on your laptop. Investigate simulated alerts, select supporting evidence, map behavior to MITRE ATT&CK and submit an incident report for feedback.

**14 investigations** · **88 synthetic events** · **29 network flows** · **12 triage decisions** · **5,225 XP**

![SOCQuest dashboard with a timed shift, mission queue and analyst progress](docs/images/dashboard.png)

Screenshots show a disposable test profile. A fresh lab starts at zero XP.

## Run locally

Install Git and Docker with the Compose plugin. On Windows, start Docker Desktop in Linux container mode.

```sh
git clone https://github.com/2K1nder/SOCQuest.git
cd SOCQuest
docker compose up -d --build
```

Open [SOCQuest](http://127.0.0.1:8787) after the containers start. The first build needs internet access. Run `docker compose stop` to stop the lab and keep your reports. Windows users can also double-click **Start SOCQuest.cmd** and **Stop SOCQuest.cmd**.

If the page is unavailable, check `docker compose ps` and `docker compose logs app`. Set the shell variable `SOC_PORT` before starting to change the port. The [API explorer](http://127.0.0.1:8787/docs) uses the same port.

## Try a first investigation

1. Open **Missions → Suspicious Login**. Read the question before selecting records.
2. Compare failed and successful sign-ins. Determine whether the account owner recognizes the session.
3. Open **Network flows**. Select a connection to see its linked event, then choose **Show all** to return to the timeline.
4. Pinpoint the requested source, choose a technique and response, then write a short summary. Explain your evidence and any uncertainty.
5. Submit the report and review the score breakdown. Export JSON or use the browser print dialog to save a PDF.

![Suspicious login timeline and incident report form](docs/images/case.png)

## Training modes

| Mode | Practice |
| --- | --- |
| Shift simulator | Choose 1–6 cases and 5–45 minutes. Start with your lowest scores or use random order. The dashboard shortcut starts three cases in 15 minutes. |
| Threat hunt | Search across missions, save queries, pin evidence and jump to the matching timeline. |
| Alert triage | Classify six alerts per round and read the reasoning behind each decision. |
| Interview mode | Answer 14 questions in your own words and compare with model answers. |
| Skill analytics | Review the latest result for each mission and prioritize weaker skills. |

### Search examples

| Query | What to inspect |
| --- | --- |
| `peer:relay.example` | Connections to the same peer in separate cases |
| `source:Sysmon -inventory` | Sysmon events excluding inventory activity |
| `source:"Cloud audit"` | A source name containing spaces |
| `sent>1000000 protocol:HTTPS` | HTTPS events with more than one million linked outbound bytes |

Spaces combine filters. Other fields include `host`, `mission`, `detail`, `time` and `received`. Each mission is independent. A shared indicator alone does not establish a connection between incidents.

![Threat hunt showing matches for a relay across two hosts](docs/images/hunt.png)

## Scoring

Evidence earns up to 40 points based on the intersection of submitted and expected records divided by their union. Extra selections reduce precision. The finding, technique and response each earn 20 points. The finding ignores case and surrounding whitespace. The analyst narrative requires 20 characters and is saved for human review.

Passing starts at 70%. XP reflects the best passing score for each mission. Repeating a mission earns only the improvement. Each 500 XP advances one level. Missed cases count as zero for the shift. Late reports still count as practice.

## Architecture

```mermaid
flowchart LR
  UI["React analyst workspace"] <-->|"HTTP on loopback"| API["FastAPI / scoring"]
  UI <-->|"Drafts, notes, pins, timer"| Local["Browser storage"]
  Files["JSON scenarios"] -->|"Validated at startup"| API
  API <-->|"Reports and XP"| DB[("PostgreSQL 16")]
  DB --- Volume["Docker volume"]
```

Docker builds the React bundle with esbuild. FastAPI serves the UI and handles grading. A transaction lock serializes XP awards for concurrent submissions to the same mission.

**Local training only.** The lab uses fictional records and summarized flows. It does not collect traffic, run attacks or monitor endpoints. All clients share one profile without authentication. Keep the loopback binding. PostgreSQL has no published host port. To replace the local development password, set `SOC_PASSWORD` before first database initialization. Removing the progress volume deletes reports. Browser data is specific to the browser and origin.

## Development and testing

With Node.js 22 and npm, run `npm ci`, `npm run build` and `npm test` for the frontend build and fixture checks. Run integration tests on a **fresh disposable project** with port 8788 free. The following commands use a POSIX shell.

```sh
export SOC_PORT=8788 COMPOSE_PROJECT_NAME=socquestcheck
docker compose up -d --build
curl -fsS --retry 20 --retry-all-errors --retry-delay 2 http://127.0.0.1:8788/api/state -o /dev/null
TEST_LAB=1 npm test
docker compose down -v
```

[CI](.github/workflows/ci.yml) builds the containers and tests the API against PostgreSQL on pushes to main and pull requests. The tests cover invalid actions, grading, retries and concurrent XP awards.

## Roadmap

- [ ] Add guided hints and explanations for individual distractors.
- [ ] Add linked investigations with a shared timeline.
- [ ] Add browser regression tests to CI.
- [ ] Support translated scenario packs.

## Contribute

Follow the [scenario guide](CONTRIBUTING.md) to add fictional cases through pull requests. Keep personal data, live credentials and real customer logs out of submissions.

## References and license

The simplified records draw on [Microsoft Sysmon](https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon) and [Windows logon auditing](https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4624). Technique identifiers link to [MITRE ATT&CK](https://attack.mitre.org/techniques/enterprise/). SOCQuest is an independent educational project.

[MIT License](LICENSE) · [2K1nder](https://github.com/2K1nder)
