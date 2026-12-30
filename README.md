<div align="center">

# TaxEase

**Which ITR form should you file, and why?**

A rules engine picks the form from your tax documents. A retrieval assistant answers questions on Indian income tax law, with citations.

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Assessment Year](https://img.shields.io/badge/AY-2026--27-5CB85C)

<img src="docs/images/form-check.jpg" alt="Form check recommending ITR-2 for a synthetic taxpayer, with the reason, the schedule to fill and the questions still open" width="800">

<sub>The Form check page, run on a synthetic taxpayer. The result stays provisional until the open questions are answered.</sub>

</div>

> [!IMPORTANT]
> TaxEase is decision support, not tax advice, and it does not file returns. Verify important decisions at [incometax.gov.in](https://www.incometax.gov.in) or with a qualified professional.

## Contents

- [Why TaxEase](#why-taxease)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Testing and evaluation](#testing-and-evaluation)
- [Deployment](#deployment)
- [Privacy and security](#privacy-and-security)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)

## Why TaxEase

Choosing the wrong ITR form can make a return defective, and the answer depends on facts spread across several documents, some of which appear in none of them.

| Problem | How TaxEase handles it |
|---|---|
| Form 16 shows only salary and TDS | Reads AIS and TIS for sales of securities, property, crypto and other signals |
| No document shows directorships, residency or foreign assets | Asks, and keeps the result *provisional* until answered |
| A language model can state eligibility rules wrongly | A deterministic rules engine chooses the form, and says which rule failed |
| The 1961 and 2025 Acts number sections differently | Every law passage carries its Act, section and page |

## Features

| Feature | What it does |
|---|---|
| **ITR form check** | Recommends a form, gives the reasons and the schedules to fill |
| **Document parsing** | Extracts Form 16 (PDF), AIS and TIS (JSON) and reports conflicts between them |
| **Tax Q&A** | Hybrid search with reranking over the law corpus, with citations |
| **Guided progress** | A four-step home page (documents, figures, questions, recommendation) that shows where you are |
| **Regime comparison** | Old versus new tax regime for an individual, with the tax under each and what would change the answer |
| **Late-filing routes** | Belated, revised and updated return options with related fees and interest (API) |
| **Form 16 extraction** | OCR and LLM extraction into an editable review screen |

### Example

A salaried taxpayer with ₹1.8 lakh of long-term gain on listed shares, which is above the ₹1.25 lakh that ITR-1 allows:

```json
{
  "recommendation": {
    "form": "ITR-2",
    "status": "final",
    "failed_rules": ["i1_cg"],
    "reasons": ["capital gains: only LTCG u/s 112A and total <= 125000; any STCG or other LTCG => not ITR-1"],
    "schedules": ["Schedule CG"]
  },
  "taxpayer": { "pan_masked": "QQ******5S", "assessment_year": "2026-27" }
}
```

<sub>Abridged output for the synthetic profile `p04_ltcg_112a_over_limit`.</sub>

## Screenshots

All screenshots use the synthetic profiles in [`backend/demo_data/`](backend/demo_data) and a throwaway local account. No real taxpayer data appears in them.

<table>
  <tr>
    <td width="50%"><img src="docs/images/home-progress.jpg" alt="Home page with the four-step progress card and three shortcuts"><br><sub><b>Home.</b> Four steps from documents to a recommendation, and shortcuts to each tool.</sub></td>
    <td width="50%"><img src="docs/images/regime-compare.jpg" alt="Old versus new tax regime comparison with a table of tax lines"><br><sub><b>Tax regimes.</b> The tax under each regime, line by line, computed by the backend.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/assistant.jpg" alt="Tax assistant answering what the income limit for ITR-1 is"><br><sub><b>Assistant.</b> Answers on the law, retrieved from the indexed documents.</sub></td>
    <td width="50%"><img src="docs/images/login.jpg" alt="Sign-in page with a brand panel and the sign-in form"><br><sub><b>Sign in.</b> Accounts are stored in PostgreSQL with hashed passwords.</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/images/home-phone.jpg" alt="The home page on a phone" width="260"><br><sub>The layout on a phone: the sidebar becomes a top bar with scrolling links.</sub></p>

## How it works

### ITR selection is rules, not AI

The inputs to form selection are structured facts such as residency, income heads and limits, so a language model does not decide it. The rules live in [`itr_rules.yaml`](backend/rules/itr_rules.yaml) and each is tagged with how well it has been verified.

```mermaid
flowchart LR
    D[Form 16 / AIS / TIS] --> E[Parsers]
    Q[Questionnaire answers] --> F[Facts]
    E --> F
    F --> R[Rules engine]
    R --> O[ITR form, reasons, open questions]
```

### Questions about the law use retrieval

```mermaid
flowchart LR
    U[Question] --> M[Mask PAN and Aadhaar]
    M --> H[BM25 + FAISS, rank fusion]
    H --> X[Cross-encoder rerank]
    X --> G{Relevant enough?}
    G -- no --> N[Say it was not found]
    G -- yes --> L[LLM answer with citations]
```

- **Structure-aware chunking.** Law PDFs are split by section, so each chunk carries one section number and its Act version. Chunks are sized for the embedding model's input window.
- **1961 and 2025 kept apart.** Returns for AY 2026-27 fall under the Income-tax Act, 1961. The 2025 Act is used when a question asks about it.
- **Safe index updates.** Only changed chunks are re-embedded. A new index is validated before it goes live, and the previous version is kept.
- **Graceful failure.** If one retriever or the reranker fails, the rest still answers. If the language model fails, the most relevant passages are returned.
- **Observability.** Each request can be traced stage by stage. An optional second model scores answers for faithfulness and relevance.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Backend | Python 3.11, FastAPI |
| Data and auth | PostgreSQL, SQLAlchemy, JWT, bcrypt |
| Retrieval | FAISS, BM25, `all-MiniLM-L6-v2` embeddings, `ms-marco-MiniLM-L-6-v2` cross-encoder |
| Language model | Groq API (`openai/gpt-oss-120b` by default) |
| Documents | PyMuPDF, Tesseract OCR |

## Getting started

### Prerequisites

- Python 3.11
- Node.js 20.9 or later
- PostgreSQL
- Tesseract OCR (for scanned documents)
- A [Groq API key](https://console.groq.com)
- About 1 GB of free RAM for the backend

### 1. Clone

```bash
git clone https://github.com/Dinesh5331/TaxEase.git
cd TaxEase
```

### 2. Add the reference documents

PDFs are not stored in Git. Without them the assistant only has the two text references in `backend/docs/eligibility/`.

Download them from official sources and place them as follows. The file names matter, because they determine how each document is labelled and cited.

| Path under `backend/docs/` | Document |
|---|---|
| `laws/Income-tax_Bill(1961).pdf` | Income-tax Act, 1961 (the Act, despite the file name) |
| `laws/Income-tax_Bill(1962).pdf` | Income-tax Rules, 1962 |
| `laws/Income-tax_Bill(2025)-amended(2026).pdf` | Income-tax Act, 2025, as amended by Finance Act 2026 |
| `laws/Finance_Bill-2026.pdf` | Finance Bill, 2026 |
| `Guidelines/itr_1-guidelines.pdf` … `itr_7-guidelines.pdf` | ITR filing instructions |

### 3. Start the backend

```bash
cd backend
python -m venv myenv
```

Activate the environment:

```powershell
.\myenv\Scripts\Activate.ps1      # Windows PowerShell
```

```bash
source myenv/bin/activate         # macOS / Linux
```

Install dependencies and create your configuration:

```bash
pip install -r requirements.txt
cp .env.example .env              # then edit .env
python -m uvicorn api.app:app --reload --port 8000
```

The search index is built on the first chat request. With the full corpus this takes several minutes on a CPU. To build it ahead of time:

```bash
python -c "from rag.main import setup; setup()"
```

Interactive API documentation is at <http://localhost:8000/docs>.

### 4. Start the frontend

In a second terminal:

```bash
cd taxeaseui
npm install
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>, create an account, and choose **Form check**.

On Windows, [`run-local.ps1`](run-local.ps1) starts both servers in their own windows (the backend on port 8001 and the site on port 3000) once the prerequisites are in place:

```powershell
powershell -ExecutionPolicy Bypass -File .\run-local.ps1
```

### Try it with synthetic data

[`backend/demo_data/`](backend/demo_data) holds 21 fictional taxpayer profiles covering common situations and edge cases. Upload a profile's `ais.json` and `tis.json` on the Form check page. To generate the matching Form 16 PDFs:

```bash
cd backend
python scripts/generate_demo_data.py
```

## Configuration

### Backend (`backend/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `SECRET_KEY` | Yes | Signs login tokens. Use a long random value |
| `GROQ_API_KEY` | Yes | Language model access |
| `GROQ_MODEL` | No | Overrides the default model |
| `ALLOWED_ORIGINS` | No | Comma-separated CORS origins (default `http://localhost:3000`) |
| `RAG_TRACE_FILE` | No | Appends one JSON trace per request to this file |
| `RAG_JUDGE_SAMPLE` | No | Fraction of answers (0 to 1) to score with a second model. Off by default |
| `RAG_JUDGE_MODEL` | No | Model used for scoring |

### Frontend (`taxeaseui/.env.local`)

| Variable | Required | Purpose |
|---|---|---|
| `API_URL` | Yes | Backend base URL without a trailing slash. Only server routes read it. `NEXT_PUBLIC_API_URL` is accepted as an older name |

## API reference

All routes are prefixed with `/api`. Everything except `/health` and `/auth/*` needs a login token in an `Authorization: Bearer <token>` header; `/auth/login` returns it.

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Health check |
| `POST` | `/auth/signup` | Create an account |
| `POST` | `/auth/login` | Log in |
| `GET` | `/auth/me` | Current user |
| `GET` | `/itr/questionnaire` | Questions for facts documents cannot prove |
| `POST` | `/itr/analyze` | Recommend a form from AIS, Form 16, TIS and answers |
| `POST` | `/itr/select` | Run the rules engine on structured facts |
| `POST` | `/regime/compare` | Compare old and new regimes |
| `POST` | `/compliance/route` | Late, revised and updated return options |
| `POST` | `/chat` | Ask a tax question |
| `POST` | `/upload` | Extract a Form 16 and suggest next steps |

Example, using a demo profile:

```bash
cd backend/demo_data/p01_salaried_simple
curl -H "Authorization: Bearer $TOKEN" -F ais=@ais.json -F tis=@tis.json -F 'answers={}' http://localhost:8000/api/itr/analyze
```

The `/chat` response includes `answer`, `citations`, `trace_id` and a `status`:

| Status | Meaning |
|---|---|
| `ok` | Answered from retrieved text |
| `not_in_documents` | The model found no answer in the passages |
| `no_relevant_context` | Nothing relevant was retrieved, so the model was not called |
| `llm_unavailable` | Model call failed; relevant passages are returned |
| `retrieval_failed` | Search is unavailable |
| `invalid_query` | Empty or unusable question |

## Testing and evaluation

Run from `backend/`:

```bash
python -m unittest discover -s tests     # unit and contract tests
python -m eval.run_eval engine           # rules engine against hand-labelled profiles
python -m eval.run_eval answers          # end-to-end Q&A (needs the index and a Groq key)
```

| Check | Current state |
|---|---|
| Rules engine | Matches all 21 hand-labelled synthetic profiles |
| Q&A answer quality | **Below its release threshold.** The golden set is a draft that no tax professional has reviewed |

The engine result shows agreement with the project's own labels. It is not a certification against the official forms. The answer evaluation uses a large share of a free Groq daily token allowance.

## Deployment

**Frontend (Vercel).** Set the project's root directory to `taxeaseui` and define `API_URL`.

**Backend on Hugging Face Spaces.** Create a PostgreSQL database (for example on [Neon](https://neon.tech)), then from `backend/`:

```bash
huggingface-cli login                                   # a token with write access
python scripts/deploy_space.py <user>/<space> --dry-run  # lists what will be uploaded
python scripts/deploy_space.py <user>/<space>
```

In the Space's settings add the secrets `DATABASE_URL`, `GROQ_API_KEY` and `SECRET_KEY`. Then set `API_URL` in Vercel to `https://<user>-<space>.hf.space` and redeploy the frontend. A public Space makes the uploaded code and documents public. Check the current limits of both free tiers.

**Backend elsewhere.** [`backend/Dockerfile`](backend/Dockerfile) builds the API and bakes the models and index into the image:

```bash
cd backend
docker build -t taxease-api .
docker run -p 7860:7860 --env-file .env taxease-api
```

- Use a host with at least 1 GB of RAM; 512 MB is not enough.
- Place the reference PDFs before building, or the image will contain only the text references.
- The Docker image has not yet been build-tested.
- [`render.yaml`](render.yaml) is a starting blueprint for Render.

Read [Privacy and security](#privacy-and-security) before making the backend public.

## Privacy and security

**What the app does**

- Uploaded files are processed in a temporary file or in memory and removed after the request.
- PAN is masked in ITR analysis results and before document text or questions reach the language model.
- Aadhaar numbers are masked in chat questions.
- Request traces store a hash of the question, not its text.
- Accounts are stored in PostgreSQL with bcrypt-hashed passwords.

**What to know**

- Chat questions and Form 16 text are sent to Groq. Names, employer and salary figures are **not** masked in Form 16 text.
- Chat, upload, form check, regime and compliance routes require a signed-in user. Sign-up is open and there is no rate limit, so anyone who registers can use your model quota. Add limits before wider use.
- Use the synthetic demo data for testing. Never commit real documents or secrets.

## Project structure

```text
TaxEase/
├── backend/
│   ├── api/           # FastAPI app and routes
│   ├── rules/         # ITR rules, engine, regime and compliance logic
│   ├── extractors/    # Form 16, AIS, TIS parsers and questionnaire
│   ├── services/      # Documents and answers to a recommendation
│   ├── rag/           # Chunking, index, retrieval, generation, tracing
│   ├── ocr/           # OCR and LLM extraction for uploads
│   ├── eval/          # Golden questions and evaluation harness
│   ├── tests/         # Test suite
│   ├── demo_data/     # Synthetic taxpayer profiles
│   └── docs/          # Reference corpus
├── taxeaseui/         # Next.js frontend: home, form check, Form 16, mapping, tax regimes, assistant
├── docs/images/       # README screenshots
├── run-local.ps1      # Starts the backend and the site on Windows
└── render.yaml
```

## Known limitations

- Covers AY 2026-27 only.
- AIS and TIS parsers were built against simplified synthetic documents, not real portal exports.
- AIS reports sale value rather than capital gain, so gains must be entered by the user.
- Some rules rest on secondary sources and still need confirmation against official instructions.
- The `/upload` flow still lets the language model suggest a form. Use **Form check** for the rules-based result.
- Question answering is weaker when a question names no form or section.

## Contributing

1. Create a branch from `main`.
2. Make your change and add tests.
3. Run the tests and `python -m eval.run_eval engine`.
4. Open a pull request describing the change.
