# RE-72 Vercel Review

Vercel `ignoreCommand` is configured as `exit 1`, so the ignored-build hook does not suppress the RE-72 build. Vercel documents that exit code 1 continues the build while exit code 0 skips it.

The RE-72 branch has an explicit Vercel preview deployment created from the branch head for review before merge.
