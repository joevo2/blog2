# Static articles on beta
The Astro route prerenders public posts keyed by their current published revision. The Worker reads the published revision before serving the associated HTML. Missing or stale assets fall back to server rendering; previews, authenticated traffic, and the editor stay on the dynamic path. Discussion loads separately and is not cached.

The test deployed manually to the beta Worker on 2026-12-17. It used a local build database populated with published-only fields read from the beta D1. Build variables and a future automated published-only content source have not been enabled in Workers Builds. This source branch does not replace the connected production branch. Do not commit database snapshots, draft content, local state, deployment credentials, or build output.

To roll forward permanently, connect a read-only published-content build source, enable the build and Worker flag, and verify the deploy-hook lifecycle and archive/feed alongside a disposable article. The existing dynamic deployment remains the rollback path.
