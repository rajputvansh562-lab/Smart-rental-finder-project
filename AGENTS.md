<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## App structure (migrated from an AI Studio / Express project)

- All database writes go through server functions in `src/lib/*.functions.ts` that verify the caller and then use the admin client; client roles only have SELECT. Why: field-level rules (pending verification, moderation) cannot be bypassed from the browser.
- Server functions open to signed-out visitors identify an optional caller with `getOptionalViewer()` in `src/lib/rental-db.server.ts`; reads then run under row-level rules. Why: one function serves visitors, owners and admins.
- `roommates` has no public read rule: the board is loaded by `listRoommates` with the admin client and mapped to card fields. Why: member account ids must not be readable through the Data API.
- Roles live in `user_roles` (`admin`, `owner`, `student`); admin is granted only by an `admin` row there (added by hand) or by `ADMIN_PASSCODE` (optional secret) for a signed-in member, never by matching an email. Why: sign-up auto-confirms emails, so an address is not proof of identity.
- Test sign-in (`startTestLogin`) covers shared tenant and owner accounts only, via a one-time server-issued token; never add a test admin. Why: it is open to every visitor.
- Shared client state stays in `AppProvider` (`src/context/`), split into `use-session`, `use-rental-data` and `use-ui-state`; pages read it with `useApp()` and call `navigate(page, id?)`, which maps to TanStack routes. Why: pages were ported from a single-page state router.
- Browser-stored choices are read in an effect after mount, never in a `useState` initializer. Why: server and browser markup must match.
- Ported pages keep the source's formatting and Tailwind classes; do not run Prettier over `src/routes/*.tsx` or `src/components/{rental,owner,property,roommates,recommendations}`. Why: reformatting pushes files over the 600-line lint limit.
- Listing photos are stored in the private `property-images` bucket and served by `src/routes/api/property-images/$.ts`. Why: public buckets are blocked in this workspace.
- AI calls use `google/gemini-4-hydrogen` through `src/lib/ai-gateway.server.ts`, with the rule-based scoring as fallback. Why: same model the source used, no extra key.
- The Google Maps browser key is read in `src/lib/maps-config.ts`; while empty the built-in fallback map shows.
