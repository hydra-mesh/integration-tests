# Experimental sandbox · breaking changes welcome

> [!IMPORTANT]
> **This entire repository is disposable test infrastructure. Hydra’s own library APIs may change freely during development. Backward compatibility is not a goal here.**

- Design AudioFusion, Transcription and other Hydra libraries for the application. An existing integration test imposes no API constraint.
- When an API changes, rewrite, replace or delete obsolete tests, adapters, examples and configurations. Skip compatibility shims, legacy flags and deprecation cycles that only serve old experiments.
- Keep useful regression coverage for the behavior that still matters. Check the new path and document how to run it.
- Treat measured results as historical evidence. Record the revisions and settings used for new results so an old experiment can be revisited through Git.
