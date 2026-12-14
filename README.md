# TraceMind — Socratic Reasoning X-Ray & Misconception Coach

> **ConstructEd 2026** · *"Build beyond the right answer to construct a new educational future."*

**Live Prototype:** https://2389400626lh-ops.github.io/tracemind/  
**Track:** App / Software Development · *Understand & Diagnose*

## 1. The Educational Problem (Why "Right Answers" Fail Learners)
When students paste homework into standard AI chatbots, they receive a polished final answer in seconds. Research in cognitive science calls the result the **illusion of competence**: students recognize a correct derivation when they see it, yet fail when asked to solve an isomorphic problem a week later because the underlying **root misconception** was never surfaced or repaired.

## 2. How TraceMind Works
TraceMind flips the interaction from *answer generation* to **reasoning diagnosis**:

1. **Answer-Locked Step Editor**: Learners write their own step-by-step reasoning trace across 6 high-frequency STEM misconception scenarios (Calculus, Computer Science, Probability, Physics, Linear Algebra, Algorithms) or paste **any custom problem** into the General Reasoning X-Ray.
2. **First-Divergence Isolation**: The client-side diagnostic engine analyzes each line, flags the exact step where understanding diverges, separates downstream propagation from the root error, and classifies the misconception.
3. **Live SVG Prerequisite & Misconception Graph**: Maps sound prerequisites, the isolated root misconception node, and impacted downstream concepts.
4. **3-Tier Socratic Scaffolding Ladder**: Progresses from *Tier 1 Conceptual Nudge* → *Tier 2 Counterexample Stress-Test* → *Tier 3 Guided Repair* without spoiling the answer.
5. **Isomorphic Transfer Verification Gate**: Once the learner repairs their reasoning trace, TraceMind unlocks a novel isomorphic Transfer Check. Only passing the transfer problem awards **Verified Mastery**.
6. **Educator Cohort Heatmap & Evaluation Telemetry**: Aggregates cohort misconception shares, tracks live Hint-to-Mastery Ratio and Transfer Accuracy, and exports structured Markdown/JSON Diagnostic Briefs.

## 3. Evaluation & Classroom Pilot Plan
TraceMind includes an in-app **Evaluation & Pilot** dashboard outlining a 4-week **Randomized Crossover Classroom Pilot** (N ≈ 120 undergraduates comparing answer-giving AI vs. Answer-Locked TraceMind) with four quantitative metrics:
- **7-Day Delayed Transfer Accuracy**
- **Misconception Recurrence Rate**
- **Hint-to-Mastery Ratio**
- **First-Pass Divergence Rate**

All analysis runs **100% client-side** in the browser—zero student PII leaves the device (FERPA-aligned) and deployment costs \$0 for under-resourced schools.

## 4. Run & Test Locally
```bash
npm test          # Runs Node.js built-in automated test suite (tests/engine.test.mjs)
npm run serve     # Serves docs/ locally on http://localhost:4173
```

## 5. AI Usage Disclosure
In accordance with ConstructEd 2026 guidelines, AI coding assistants were used to accelerate UI scaffolding, test drafting, and documentation while all pedagogical design, misconception taxonomy, and verification were curated and tested by the author.

## License
MIT © 2026 Hao Li
