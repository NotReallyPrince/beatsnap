# Contributing to BeatSnap

First off, thank you for considering contributing to BeatSnap! 🎵

## Table of Contents
- [Code of Conduct](#code-of-conduct)
- [How Can I Contribute?](#how-can-i-contribute)
- [Development Setup](#development-setup)
- [Pull Request Process](#pull-request-process)
- [Style Guidelines](#style-guidelines)
- [Commit Messages](#commit-messages)

## Code of Conduct

This project and everyone participating in it is governed by respect and professionalism. By participating, you are expected to uphold this code.

### Our Standards

- Be respectful and inclusive
- Accept constructive criticism
- Focus on what is best for the community
- Show empathy towards other community members

## How Can I Contribute?

### Reporting Bugs

Before creating bug reports, please check the existing issues to avoid duplicates.

**When creating a bug report, include:**
- A clear and descriptive title
- Steps to reproduce the issue
- Expected behavior
- Actual behavior
- Screenshots (if applicable)
- Your environment (OS, browser, Node version)

### Suggesting Enhancements

Enhancement suggestions are tracked as GitHub issues.

**When creating an enhancement suggestion, include:**
- A clear and descriptive title
- Detailed description of the proposed feature
- Why this enhancement would be useful
- Possible implementation approach (optional)

### Your First Code Contribution

Unsure where to begin? Look for issues labeled:
- `good first issue` - Simple issues for beginners
- `help wanted` - Issues that need assistance

## Development Setup

1. **Fork and clone the repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/beatsnap.git
   cd beatsnap
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   # or npm install
   ```

3. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

4. **Start development server**
   ```bash
   pnpm dev
   ```

5. **Make your changes**
   - Write clean, readable code
   - Follow the existing code style
   - Add comments for complex logic
   - Test your changes thoroughly

## Pull Request Process

1. **Update your fork**
   ```bash
   git fetch upstream
   git merge upstream/main
   ```

2. **Test your changes**
   - Ensure the app builds without errors: `pnpm build`
   - Test all affected features
   - Check for console errors

3. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add amazing feature"
   ```

4. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

5. **Create a Pull Request**
   - Go to the original repository
   - Click "New Pull Request"
   - Select your fork and branch
   - Fill in the PR template with details
   - Link any related issues

### Pull Request Guidelines

- Keep PRs focused on a single feature or fix
- Include screenshots for UI changes
- Update documentation if needed
- Ensure all checks pass
- Respond to review feedback promptly

## Style Guidelines

### Code Style

- **TypeScript**: Use TypeScript for all new files
- **Naming Conventions**:
  - Components: PascalCase (e.g., `SongCard.tsx`)
  - Functions/variables: camelCase (e.g., `handleDownload`)
  - Constants: UPPER_SNAKE_CASE (e.g., `API_BASE_URL`)
- **Formatting**: Use Prettier for code formatting
- **Imports**: Group and order imports logically
  ```typescript
  // 1. React/Next.js imports
  import React from 'react';
  import { useRouter } from 'next/navigation';
  
  // 2. Third-party libraries
  import { Button } from '@/components/ui/button';
  
  // 3. Local imports
  import { useAppContext } from '@/app/context/AppContext';
  ```

### Component Guidelines

- Use functional components with hooks
- Keep components small and focused
- Extract reusable logic into custom hooks
- Use proper TypeScript types/interfaces

**Example:**
```typescript
interface SongCardProps {
  title: string;
  artist: string;
  thumbnail: string;
  onPlay: () => void;
}

export function SongCard({ title, artist, thumbnail, onPlay }: SongCardProps) {
  return (
    <div className="song-card">
      {/* Component content */}
    </div>
  );
}
```

### CSS/Styling

- Use Tailwind CSS utility classes
- Follow existing styling patterns
- Keep responsive design in mind
- Use Shadcn UI components when possible

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples
```bash
feat(search): add real-time search suggestions

fix(download): resolve download queue progress issue

docs: update installation instructions

style(ui): improve button hover states

refactor(api): optimize YouTube API client
```

## Project Structure Guidelines

When adding new features:

### Adding a new page
```
src/app/
  your-page/
    page.tsx         # Main page component
    layout.tsx       # Page layout (if needed)
    loading.tsx      # Loading state (if needed)
```

### Adding a new component
```
src/components/
  YourComponent.tsx  # For shared components

src/app/components/
  YourComponent.tsx  # For page-specific components
```

### Adding a new API route
```
src/app/api/
  your-route/
    route.ts         # API endpoint
```

## Testing

Before submitting a PR:

1. **Build the project**
   ```bash
   pnpm build
   ```

2. **Test manually**
   - Test your changes in different browsers
   - Test on mobile devices (or use browser DevTools)
   - Verify dark/light theme compatibility

3. **Check for errors**
   - No console errors
   - No TypeScript errors
   - No build warnings

## Getting Help

- 💬 Join discussions in GitHub Discussions
- 📱 Contact on Telegram: [@notreallyprince](https://t.me/notreallyprince)
- 📧 Open an issue for questions

## Recognition

Contributors will be recognized in:
- README.md credits section
- Release notes for their contributions
- GitHub contributors page

Thank you for contributing to BeatSnap! 🎵✨
