# Contributing to Thanos

First off, thank you for considering contributing to Thanos! 🎉

## Code of Conduct

This project adheres to a simple principle: **Be respectful and constructive.**

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check existing issues. When creating a bug report, include:

- **Clear title and description**
- **Steps to reproduce** the behavior
- **Expected vs actual behavior**
- **Screenshots** if applicable
- **Environment details** (OS, Tauri version, etc.)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues. When creating an enhancement suggestion, include:

- **Clear title and description**
- **Use case** - why is this enhancement useful?
- **Proposed solution** if you have one

### Pull Requests

1. **Fork** the repo and create your branch from `main`
2. **Follow the code style** - use the existing patterns
3. **Test your changes** thoroughly
4. **Update documentation** if needed
5. **Write clear commit messages**

## Development Setup

```bash
# Clone your fork
git clone https://github.com/yourusername/thanos.git
cd thanos/thanos

# Install dependencies
bun install

# Run in dev mode
npm run tauri dev
```

## Code Style

- **TypeScript/React**: Follow existing patterns, use functional components
- **Rust**: Follow standard Rust conventions, use `cargo fmt`
- **CSS**: Use CSS custom properties, follow the design system

## Design System

When adding UI components:
- Use existing CSS custom properties from `index.css`
- Follow the Cosmic Luxury aesthetic
- Ensure components work across all 3 themes
- Add smooth transitions and animations

## Commit Messages

- Use present tense ("Add feature" not "Added feature")
- Use imperative mood ("Move cursor to..." not "Moves cursor to...")
- Limit first line to 72 characters
- Reference issues and pull requests

## Questions?

Feel free to open an issue with your question!

---

**Thank you for contributing!** 🚀
