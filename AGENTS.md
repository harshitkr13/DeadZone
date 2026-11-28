# Working on DeadZone

1. Read [the project brain](docs/brain/brain.md) and the specifications relevant to the task.
2. Inspect the actual files, Git state and outstanding edits before planning a change.
3. Work exclusively within the phase the developer has approved. Phase 01 is approved on the local technical foundation branch. Codex implements approved work, tests it, debugs defects and maintains its records. Phase 02 requires independent review and explicit approval.
4. Explain the approach before significant changes. The developer approves phase scope and significant design decisions.
5. Attribute Codex-generated source and assets accurately. The developer reviews results, provides gameplay feedback and authorizes Git operations.
6. Bring requirement changes to the developer for approval and record the decision.
7. Justify each new dependency. Changes to the approved stack require approval.
8. Keep modules focused and maintainable. Prefer simple functions and explicit data flow.
9. Deliver real behavior. Never fake features or hardcode verification results.
10. Run appropriate checks and report actual outcomes, including failures and checks skipped.
11. Update the relevant specification when a decision changes.
12. Record AI contributions in [the assistance log](docs/AI_ASSISTANCE_LOG.md) and asset provenance in [the registry](docs/ASSET_REGISTRY.md).
13. Obtain explicit approval before committing, pushing, merging or rewriting history.
14. Stop at the phase boundary and await explicit approval.
15. Report blockers, uncertainties and incomplete work transparently.
