# Channel Polish

Normalize channel name to remove fancy Unicode characters, remove hyphen and capitalize (or title case). Based on cleanChannelName.

A port of the [No Fancy](https://github.com/Mara-Li/vc-no-fancy) Vencord plugin by Mara-Li and AutumnVN. See [its description](plugins/channel-polish/ADDON.md) for the settings.

An [Unbound](https://unbound.rip) addon workspace scaffolded with `ubd create`.

## Development

```sh
bun install
bun run dev
```

`ubd dev` watches every addon under `plugins/` and `themes/`, rebuilding the one you change.

## Building

```sh
bun run build
```

Builds every addon once into its `dist/` directory. `main` ignores `dist/`: only the release workflow commits it.

## Releasing

1. Set the new `version` in `plugins/channel-polish/manifest.json`, then commit and push to `main`.
2. Tag that commit with the same version and push the tag:

    ```sh
    git tag v1.2.0
    git push origin v1.2.0
    ```

    The [release workflow](.github/workflows/release.yml) checks and builds the addon, then commits its `dist/` to the `release` branch.

3. Once the workflow has passed, submit the build for review (`bunx ubd auth login` the first time):

    ```sh
    git switch release
    git pull --ff-only
    bunx ubd publish --addon mara-li.channel-polish --ref release
    git switch main
    ```

## Learn more

- Plugins: https://docs.unbound.rip/plugins/introduction
- Themes: https://docs.unbound.rip/themes/introduction
- Manifest reference: https://unbound.rip/docs/developer/publishing/manifest
