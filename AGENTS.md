# VRAM Calculator guidance

## Identity and Git

- Use only the repository owner's explicitly approved solo GitHub account for commits and pushes. Verify the remote owner before publishing. Keep work local when the account is unconfirmed.
- Keep commits focused and use Conventional Commit subjects. Add one entry per commit to docs/generated/summary.md.

## Secret handling

- Keep secrets out of source, logs, examples, and browser bundles. Vite's VITE_ variables are public.
- Verify .gitignore covers environment files, credentials, node_modules, dist, Wrangler and Vercel state, and generated Android builds. Keep only dummy or empty values in .env.example.
- Review staged paths and changes before committing.

## App conventions

- Keep the app static, maintain TypeScript strict mode, and keep production sourcemaps disabled in vite.config.ts.
- Use semantic CSS variables from themes.css. Preserve all five themes and the local fallback.
- Include AppShell, ThemeSwitcher, RelatedToolsBar, NetworkFooter, and SupportModal. Keep payment destinations optional.
- Provide a ready-to-paste registry.json entry for each clone. Register a stable slug and mark the app live after verifying its published URL.

## Verification and handoff

- Run npm run typecheck and npm run build. Check generated PWA output when the build or install configuration changes.
- End each task that edits files with the changes, verification results, any environment or manual steps, and a short changelog entry.
