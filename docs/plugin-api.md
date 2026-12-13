# Omen first-party plugin API (version 1)

## Trust and scope

The current Plugin Center executes only first-party modules bundled in this repository. It does not evaluate downloaded JavaScript, discover GitHub code for execution, or claim third-party plugins are safe. A normal website also cannot install packages into a host Linux system.

First-party plugin UI is mounted through `FirstPartyPluginCenter`. Each module receives only the explicit data/callbacks it needs; it does not receive the whole Galaxy state or VFS. Plugin preferences are stored in a versioned, namespaced localStorage record (`omen_first_party_plugins_v1`) and contain only enabled state and schema-defined settings. The three current capability declarations are `local-settings`, `clock-read`, and `appearance-write`.

## Versioned manifest

Every plugin manifest includes:

- `apiVersion: 1`, unique `id`, `name`, `version`, `description`, and repository `source`.
- An explicit `requestedCapabilities` array.
- A `settingsSchema` that declares supported numeric/select controls.
- Lifecycle stages: `load → enable → configure → disable → uninstall`.

A plugin's lifecycle is represented by React mount/effect cleanup and explicit manager callbacks. Timers and subscriptions must be cleaned on disable/unmount. Storage payloads must be validated before they are used, and plugin settings must not include secrets.

## Adding a bundled plugin

1. Add a typed manifest to `src/lib/first-party-plugins.ts`.
2. Implement the feature in `src/components/first-party-plugin-center.tsx` or a dedicated component.
3. Request only capabilities that feature needs. Do not add a generic arbitrary-code executor.
4. Add schema defaults and safe migration/normalization for persisted values.
5. Implement enable, disable, configure, and uninstall behavior and ensure all intervals/listeners are cleaned up.
6. Add tests for its business logic and verify a full page mount in a browser before claiming completion.

This API is for reviewable repository-owned modules, not an isolation boundary against malicious bundled code. Third-party executable plugin loading is intentionally unsupported until a separately sandboxed, restrictive messaging architecture and review process exists.
