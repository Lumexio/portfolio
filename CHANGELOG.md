# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project follows semantic versioning when releases are tagged.

## [Unreleased]

### Changed

- Redesigned the page: live ASCII lily in the hero, one row per live product with its
  platforms and stack, and a technology-by-product matrix in place of the logo grid.

### Fixed

- The hero lily no longer stops at a hard edge on wide screens; it spreads across the
  page and fades into the next section.

### Removed

- Full-page Three.js background, the four ship models (about 34 MB), and the
  `three`, `svelte-cubed`, Spline, icon and Sass dependencies.

### Added

- Repository templates and pull-request build validation.
- Dependabot updates for npm packages and GitHub Actions.
