# M8 Provider Decision

Atlas uses the Gemini Developer API through a small REST adapter rather than adding a provider SDK dependency.

The default model is `gemini-2.5-flash-lite` because Google currently lists a free tier for it. The provider remains behind `AIProvider`, so the model/provider can be replaced later without changing the receptionist UI or domain flow.

No provider secret is bundled in the repository.
