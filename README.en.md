# dsh-per-session-folders

[Simplified Chinese](README.md) | English

Give each DSH session its own working directory. When you run multiple sessions in the same workspace, their files no longer pile up in the workspace root.

[Installation](#installation) | [Features](#features) | [Settings screenshot](#settings-screenshot) | [Development](#development)

## Installation

Compatible with DSH `>=0.2.1-rc.3 <0.3.0`.

If you have [hhuapen/dsh-per-session-folder](https://github.com/hhuapen/dsh-per-session-folder) installed, uninstall it first. Both plugins manage the session's working directory.

### Command line (`dsh web`)

```sh
dsh plugin --profile web add "github:Decmoe47/dsh-per-session-folders"
```

Restart `dsh web` after installation. If you use a custom profile, replace `web` with its name. If you have already cloned this repository, you can also run `dsh plugin --profile web add .` from the repository root.

### Desktop app

Open **Plugins > Add Plugin**, paste this repository's GitHub URL into the package name or URL field, click **Install**, and follow the prompts to enable the plugin. You do not need to download the source first.

Once enabled, you can change the options under **Settings > Session Folders**. By default, starting a new session creates a folder in its workspace and switches to it.

## Features

### Working directories

- **Enable by workspace**: Apply the plugin to all workspaces or just the ones you select.
- **Choose when to create folders**: Create the folder when you start a session or wait until you send the first message.
- **Choose where to store folders**: The default is the workspace root, but you can use a shared location instead. Includes a folder picker and access checks, with support for `~` and `%ENV%` variables.
- **Resume sessions**: Keep using the same folder after restarting DSH or reopening a session.
- **Share folders with subagents**: Subagents use the parent session's working directory instead of getting their own.
- **View and open paths**: Hover over a session in the list to see its actual working directory. Click the path to copy it, or use DSH's **Open In** to open it.

### Folder naming

- **Build your own folder names**: Combine the creation time, session ID, title, and number in any order. Customize the separator and time format, and preview the result in Settings.
- **Keep names in sync with titles**: If the folder name includes the session title, it updates when DSH generates a title or you edit it manually.
- **Number sessions per workspace**: If you use session numbers, each workspace counts up from `#1` independently. Numbers are never reused after a restart, archive, or deletion.
- **Show numbers in titles**: With numbering enabled, the plugin also prefixes session titles by default, for example `#1 Fix login timeout`, without interfering with DSH's automatic title generation.
- **Handle conflicts and length limits**: The plugin handles characters and names that Windows does not allow, adds `-2`, `-3`, and so on to resolve conflicts, and prioritizes keeping the number and ID when shortening a name.

### Retention and cleanup

- **Optional automatic deletion**: Off by default. When enabled, the plugin deletes a folder and all its contents only after confirming that the session was permanently deleted and still owns the folder.
- **Archiving keeps files**: Archiving preserves the folder and numbering records. Removing a workspace clears only its records, not its folders on disk.
- **No migration for existing sessions**: Installing or upgrading the plugin does not move sessions that have already started or take over manually assigned working directories.
- **Disabling and uninstalling**: Disabling stops the plugin from creating or switching directories. Uninstalling leaves existing folders intact.

Automatic deletion works with the permanent deletion features of `dsh-session-manager` and `dsh-archive-manager`. DSH `0.2.2-rc.5`'s built-in archive action does not trigger deletion.

## Settings screenshot

By default, folder names use the creation time and session title, for example `2026-12-08T09-30-00-Fix login timeout`. The screenshot shows a different setup: put the session number first, set the date format to `YYYY-MM-DD`, and use `_` as the separator to get `#1_2026-12-08`.

<img src="docs/images/session-folders-settings.png" alt="DSH Session Folders settings: workspace scope, folder location, naming rules, and live preview" width="720">

## Development

```sh
npm test
```

After changing the naming rules, run `npm run build` to update the naming preview in Settings before running tests.

## Acknowledgments and license

This project was inspired by [hhuapen/dsh-per-session-folder](https://github.com/hhuapen/dsh-per-session-folder) and implemented independently.

License: MIT.
