# GitHub portfolio review

Reviewed 2026-10-20. Scope: 26 accessible repositories owned by bharath0757, including two private repositories. Default-branch listings, available READMEs, manifests, and representative implementation files were inspected. This is a portfolio-content review, not a complete security audit or execution test.

The initial review covered 26 repositories. The current portfolio preserves the owner's edited selection of 19 projects, with five featured applications including Quizora. Private repositories have no public source link. Every retained project has an expanded description and technology stack grouped by role.

## Production links verified on 2026-10-20

Vercel project/domain assignments and READY production deployments were checked against repository metadata. These are stable production domains, not branch preview links. This verifies deployment mapping and readiness, not end-to-end application behavior.

| Project | Production URL |
| --- | --- |
| Quizora | https://quizora-rosy.vercel.app/ |
| CrimeLensAI | https://crime-lens-ai-two.vercel.app/ |
| ForgeIQ | https://forge-iq-omega.vercel.app/ |
| FloodGuard AI | https://gvmc-flood-guard-ai-web.vercel.app/ |
| FocusMate | https://focusmateai.vercel.app/ |
| SwasthyaSetu AI | https://swatsyasetu-ai-cdkh.vercel.app/ |
| TrustGuard | https://trust-guard-n956.vercel.app/ |
| GB Cinemas | https://movie-ticket-booking-zeta-three.vercel.app/ |

Quizora's current README was checked for React/TypeScript/Vite, Supabase Auth/PostgreSQL, Vercel hosting, and database-enforced quiz scoring. Its optional Study Kit is described as requiring the appropriate migrations and server configuration. Unverified live URLs were not invented for the remaining projects. The historical repository-level findings below remain useful context beyond the current portfolio selection.

## Findings worth addressing

- CrimeLensAI is a team project. The README identifies Bharath as entity-extraction lead. Current stack is React/Vite, FastAPI/spaCy, PostgreSQL, and Neo4j, replacing the older Next.js/LangChain description.
- Pulse-AI_claude documents an implementation that is not committed on the reviewed default branch.
- Smart-Waste-Management-2 references missing source and a backend outside the repository. Commit the actual application and make setup reproducible.
- GVMC_FloodGuard.AI has stale HackYatra planning documents. Update its README to match the React/Vite flood-management application.
- TrustGuard retains a starter README and demo allowances in its exam lifecycle. Document these before presenting production security claims.
- Currency-Exchanger needs its requests import, a runnable entry point, and current API setup validation.
- Empty, README-only, and guided tutorial repositories are labeled explicitly. No wins, scalability benchmarks, or production deployments were inferred.

## Repository coverage

| Repository | Portfolio status | Evidence reviewed |
|---|---|---|
| CrimeLensAI | Containerized for cloud deployment | Default-branch contents, README or implementation/configuration |
| Forge_IQ | Full-stack prototype | Default-branch contents, README or implementation/configuration |
| GVMC_FloodGuard.AI | Multi-service prototype | Default-branch contents, README or implementation/configuration |
| FocusMate_AI | Static application | Default-branch contents, README or implementation/configuration |
| Swatsyasetu-AI | Full-stack prototype | Default-branch contents, README or implementation/configuration |
| TrustGuard | Security workflow prototype | Default-branch contents, README or implementation/configuration |
| Quizora | Private source | Default-branch contents, README or implementation/configuration |
| CityPulse | Browser prototype | Default-branch contents, README or implementation/configuration |
| apex-stadium-ai | Interactive simulation | Default-branch contents, README or implementation/configuration |
| Movie_ticket_booking | Flask demo | Default-branch contents, README or implementation/configuration |
| Quiz-App | Browser application | Default-branch contents, README or implementation/configuration |
| basic-calculator | Learning exercise | Default-branch contents, README or implementation/configuration |
| Currency-Exchanger | Incomplete exercise | Default-branch contents, README or implementation/configuration |
| My-mini-site | HTML/CSS exercise | Default-branch contents, README or implementation/configuration |
| playing-cards-demo-site | HTML/CSS exercise | Default-branch contents, README or implementation/configuration |
| Book-Inventory-demo-site | HTML/CSS exercise | Default-branch contents, README or implementation/configuration |
| Technical-Document-page- | HTML/CSS exercise | Default-branch contents, README or implementation/configuration |
| Product-Launching-page | HTML/CSS exercise | Default-branch contents, README or implementation/configuration |
| Pulse-AI_claude | Documentation only | Default-branch contents, README or implementation/configuration |
| Smart-Waste-Management-2 | Incomplete source bundle | Default-branch contents, README or implementation/configuration |
| Smart-Waste-Management | README only | Default-branch contents, README or implementation/configuration |
| Build-a-User-Configuration-Manager | README only | Default-branch contents, README or implementation/configuration |
| skills-introduction-to-github | Guided exercise | Default-branch contents, README or implementation/configuration |
| skills-introduction-to-github-1 | Guided exercise | Default-branch contents, README or implementation/configuration |
| desktop-tutorial | Private tutorial | Default-branch contents, README or implementation/configuration |
| snapframe | Empty repository | Default-branch contents (empty) |

Original source links are stored in content/portfolio.json. The repository visibility settings and GitHub files were not changed.
