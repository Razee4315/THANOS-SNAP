# THANOS

<div align="center">

<img src="src/assets/logo.svg" alt="Thanos Logo" width="120" />

**Perfectly balanced, as all things should be.**

A desktop application that randomly removes exactly half of the files in any directory.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-blue.svg)](https://tauri.app/)
[![React](https://img.shields.io/badge/React-19-61dafb.svg)](https://reactjs.org/)

</div>

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="screenshot/home.png" alt="Home Screen" width="100%" />
      <p align="center"><strong>Home Screen</strong></p>
    </td>
    <td width="50%">
      <img src="screenshot/Preview-Change.png" alt="Preview Changes" width="100%" />
      <p align="center"><strong>Preview Changes</strong></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="screenshot/confirmation.png" alt="Confirmation Modal" width="100%" />
      <p align="center"><strong>Confirmation</strong></p>
    </td>
    <td width="50%">
      <img src="screenshot/setting.png" alt="Settings" width="100%" />
      <p align="center"><strong>Settings</strong></p>
    </td>
  </tr>
</table>

## Features

- **Random Selection**: Cryptographically random selection of exactly 50% of eligible files
- **Protected Patterns**: Automatically protects critical files (`.git`, `node_modules`, `.env`, etc.)
- **Beautiful UI**: Cosmic luxury design with 3 stunning themes
- **Safe Preview**: Review exactly which files will be removed before execution
- **Cross-Platform**: Built with Tauri for Windows, macOS, and Linux
- **Native Performance**: Rust backend for blazing-fast file operations

## Themes

Choose from 3 carefully crafted themes:

- **Cosmic** (Default): Deep purple-black with gold accents
- **Midnight**: Dark blue with electric blue highlights  
- **Void**: True black with crimson power

## Installation

### Download Pre-built Binary

Download the latest release for your platform from the [Releases](https://github.com/yourusername/thanos/releases) page.

### Build from Source

**Prerequisites:**
- [Rust](https://www.rust-lang.org/tools/install) (latest stable)
- [Node.js](https://nodejs.org/) 18+ or [Bun](https://bun.sh/)
- Platform-specific dependencies for Tauri ([see docs](https://tauri.app/v2/guides/prerequisites/))

**Steps:**

```bash
# Clone the repository
git clone https://github.com/yourusername/thanos.git
cd thanos/thanos

# Install dependencies
npm install
# or
bun install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

## Usage

1. **Launch** the application
2. **Select Directory** - Click the "Select Directory" button and choose a folder
3. **Preview** - Review the randomly selected files that will be removed
4. **Confirm** - Type `SNAP` to confirm the deletion
5. **Execute** - Watch as exactly half of the eligible items are removed

>  **Warning**: This action is **irreversible**. Deleted files cannot be recovered. Always ensure you have backups of important data.

## Protected Patterns

The following patterns are automatically protected from deletion:

- `.git` - Git repository data
- `.svn` - Subversion data
- `node_modules` - Node.js dependencies
- `.env` - Environment variables
- `.vscode` - VS Code settings
- `.idea` - JetBrains IDE settings
- `__pycache__` - Python cache
- `Cargo.lock` - Rust dependency lock
- `package-lock.json` - NPM lock file

## Tech Stack

- **Frontend**: React 19 + TypeScript + Vite
- **Backend**: Rust + Tauri 2.0
- **Styling**: Custom CSS with Cosmic Luxury design system
- **Fonts**: Sora (display), Plus Jakarta Sans (body), JetBrains Mono (code)

## Project Structure

```
thanos/
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── contexts/          # React contexts
│   ├── assets/            # Images and static files
│   └── index.css          # Design system
├── src-tauri/             # Rust backend
│   ├── src/               # Rust source code
│   └── icons/             # Application icons
└── public/                # Public assets
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This application permanently deletes files. Use at your own risk. The authors are not responsible for any data loss. Always maintain backups of important files.

## Acknowledgments

- Inspired by the this [Repo](https://github.com/soldatov-ss/thanos)
- Built with [Tauri](https://tauri.app/)
- UI design inspired by cosmic and luxury aesthetics

---

<div align="center">

Made with ⚡ by [Saqlain Abbas](https://github.com/Razee4315)

**Remember: With great power comes great responsibility.**

</div>
