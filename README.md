<!-- Generated from profile.json by scripts/build.mjs. Edit the JSON, not this file. -->
<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg">
  <img src="./assets/hero-dark.svg" alt="Sumanth Nalamalapu — Knowledge Graphs &amp; Agentic AI. M.S. Data Science @ Texas A&amp;M · Research Assistant, Digital Twin / TAU Lab" width="100%">
</picture>

<a href="https://www.linkedin.com/in/sumanth-reddy-n/"><img alt="LinkedIn" src="https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white"></a> <a href="https://sumanth-reddy.lovable.app"><img alt="Portfolio" src="https://img.shields.io/badge/Portfolio-0F766E?style=flat-square&logo=googlechrome&logoColor=white"></a> <a href="mailto:sumanth.nalamalapu@gmail.com"><img alt="Email" src="https://img.shields.io/badge/Email-EA4335?style=flat-square&logo=gmail&logoColor=white"></a>

</div>

### `$ cat model_card.yaml`

```yaml
model_id: N-V-Sumanth-Reddy/sumanth
pipeline_tag: knowledge-graph-question-answering
base_model: B.Tech Electrical Engineering (IIT Palakkad, 2019–23)
fine_tuned_on:
  - nuclear engineering
  - health digital twins
  - materials science
  - animal science
  - petroleum engineering
  - biology
  - transportation
training:
  industry: Test Automation, SEDEMAC → AI Engineer, nkBank → AI Engineering Intern, Honeywell
  graduate: M.S. Data Science, Texas A&M (GPA 3.9)
  current: Graduate Research Assistant, Digital Twin Lab / TAU Lab
intended_use:
  - hybrid KG + RAG behind agentic systems
  - ontology KGs over MQTT / IoT telemetry
  - document KGs from manuals and papers
  - multi-hop and tree-over-graph retrieval
  - on-prem agents on local models
eval_policy: KG method, model and agent pattern are each picked by benchmark, never by default
limitations: will ask how your triples were extracted before trusting the answer
license: open to hackathons, collaborations and knowledge-graph talk
```

### `neo4j$ MATCH (me)-[*]->(work)` &nbsp;·&nbsp; my work as a knowledge graph

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/graph-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/graph-light.svg">
  <img src="./assets/graph-dark.svg" alt="Knowledge graph: Sumanth linked to 4 areas (KG Construction, Graph Retrieval, Agentic Systems, Models &amp; Evals), each linked to the work built in it and the tools it uses" width="100%">
</picture>

### `$ cat research/open_questions.md` &nbsp;·&nbsp; what I'm researching

Open questions I'm working on, at every step of the KG pipeline:

- **Triplet-level accuracy**: how precise each extracted fact is, and how stable extraction stays across repeat runs on the same corpus
- **Subgraphs vs one giant graph**: when focused, task-scoped subgraphs beat querying the whole graph
- **Incremental KG construction**: growing the graph as new documents and sensor streams arrive, without a full rebuild
- **RL + KG**: reinforcement learning (Q-learning, DQN, custom reward design) for graph construction and traversal
- **Next up**: multimodal KGs, schema and ontology induction, and post-training for more dependable agents

### `$ ls ./graphs` &nbsp;·&nbsp; selected work

<table>
<tr>
<td width="50%"><a href="https://www.linkedin.com/in/sumanth-reddy-n/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/kg-extraction-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/kg-extraction-light.svg">
  <img src="./assets/cards/kg-extraction-dark.svg" alt="KG Extraction Pipelines: +22–25% relation-extraction F1" width="100%">
</picture></a></td>
<td width="50%"><a href="https://www.linkedin.com/in/sumanth-reddy-n/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/kg-rag-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/kg-rag-light.svg">
  <img src="./assets/cards/kg-rag-dark.svg" alt="KG-Augmented Agentic RAG: +26% answer faithfulness" width="100%">
</picture></a></td>
</tr>
<tr>
<td width="50%"><a href="https://www.linkedin.com/in/sumanth-reddy-n/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/kg-bench-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/kg-bench-light.svg">
  <img src="./assets/cards/kg-bench-dark.svg" alt="KG Construction Benchmarks: 4 quality axes scored" width="100%">
</picture></a></td>
<td width="50%"><a href="https://www.linkedin.com/in/sumanth-reddy-n/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/edge-agents-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/edge-agents-light.svg">
  <img src="./assets/cards/edge-agents-dark.svg" alt="Edge KG-RAG Agents: 10K+ manuals in the graph" width="100%">
</picture></a></td>
</tr>
<tr>
<td width="50%"><a href="https://github.com/N-V-Sumanth-Reddy/ISR-Project"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/hybrid-rag-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/hybrid-rag-light.svg">
  <img src="./assets/cards/hybrid-rag-dark.svg" alt="Citation-Grounded RAG Search: 0.812 nDCG@10 (was 0.620)" width="100%">
</picture></a></td>
<td width="50%"><a href="https://github.com/N-V-Sumanth-Reddy/RGB_Benchmarking-implentation-of-LLM-s"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/rag-robustness-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/rag-robustness-light.svg">
  <img src="./assets/cards/rag-robustness-dark.svg" alt="RAG Robustness Benchmarks: 2 benchmarks implemented" width="100%">
</picture></a></td>
</tr>
<tr>
<td width="50%"><a href="https://github.com/N-V-Sumanth-Reddy/PDF-parser-Comparison-for-RAG-applications"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/pdf-extract-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/pdf-extract-light.svg">
  <img src="./assets/cards/pdf-extract-dark.svg" alt="PDF Extraction for RAG: 4 s vs ~10 min LLM vision" width="100%">
</picture></a></td>
<td width="50%"><a href="https://www.linkedin.com/in/sumanth-reddy-n/"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/cards/nkbank-rag-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/cards/nkbank-rag-light.svg">
  <img src="./assets/cards/nkbank-rag-dark.svg" alt="Multimodal RAG for Banking: 97% precision@5" width="100%">
</picture></a></td>
</tr>
</table>

<sub>Cards link to the code where it's public (<a href="https://github.com/N-V-Sumanth-Reddy">GitHub</a>, including the <a href="https://github.com/N-V-Sumanth-Reddy/RAG_Bench_marking_Implementation_of_LLM-s">RAGBench harness</a>); research and company work link to <a href="https://www.linkedin.com/in/sumanth-reddy-n/">LinkedIn</a>.</sub>

### `>>> sumanth.fit()` &nbsp;·&nbsp; training log

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/career-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/career-light.svg">
  <img src="./assets/career-dark.svg" alt="Career as a rising training curve: B.Tech EE · IIT Palakkad, Test Automation · SEDEMAC, AI Engineer · nkBank, M.S. Data Science · TAMU, Research Asst · TAU Lab, AI Eng Intern · Honeywell, joining Honeywell" width="100%">
</picture>

### `$ tail hackathons.log` &nbsp;·&nbsp; weekends well spent

Give me a weekend, a problem I've never seen, and a good team, and I'm all in.

```log
[2025] 2× WINNER       TAMU Datathon
[2025] FINALIST        Google Agentic AI Hackathon
[2025] JUDGE & MENTOR  HackMIT
[next] ???       your hackathon, if you need a KG person
```

<sub>Also: TEX-E Fellow 2026 (MIT Martin Trust Center × Greentown Labs) · Hagan Scholar 2025 · Regional Maths Olympiad Scholar 2017</sub>

<details>
<summary><b><code>$ cat requirements.txt</code></b> &nbsp;·&nbsp; tech stack</summary>

```python
# knowledge graphs
neo4j  falkordb  autoschemakg  graphrag  kg-gen  docling  unstructured

# rag & retrieval
bm25  dense-retrieval  rrf  cross-encoders  faiss  chromadb

# evaluation
deepeval  ragas  alce  llm-as-judge  rgb  ragbench

# reinforcement learning
q-learning  dqn  reward-design

# models & compute
pytorch  transformers  vllm  ollama  fine-tuning  xgboost  slurm

# frameworks
langchain  langgraph  pyspark  kafka  airflow  databricks  docker  aws

# languages
python  cpp  sql
```

</details>

### `kg$ build --incremental --watch` &nbsp;·&nbsp; a knowledge graph building itself

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/kg-live-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./assets/kg-live-light.svg">
  <img src="./assets/kg-live-dark.svg" alt="Animation: papers, manuals, sensors stream triples into a graph across nuclear, health, materials, animal sci, petroleum, biology, transport; an agent then answers &quot;which studies share a method?&quot; and &quot;what links well telemetry to corrosion?&quot; by walking multi-hop paths with citations" width="100%">
</picture>

<sub>An illustrative loop of how I work: sources stream in as triples, the graph grows incrementally and merges entities across domains, and an agent answers by walking multi-hop paths and citing what it used.</sub>

<div align="center">

<br>

**always up for knowledge graphs, local models, or the next hackathon** → [sumanth.nalamalapu@gmail.com](mailto:sumanth.nalamalapu@gmail.com)

<sub><code>MERGE (you)-[:CONNECTED_TO]->(sumanth)</code></sub>

</div>
