# Project Development Instructions

## Project Goal

Develop a desktop-first Soccer Management System using React and TypeScript. The website will later be converted into a Windows desktop application.

## Technology Stack

- Frontend: React, TypeScript, Vite
- Styling: Native CSS
- Navigation: React Router
- Icons: Lucide React
- Backend: ASP.NET Core Web API (planned)
- Database: PostgreSQL (planned)
- Windows application: Tauri (planned)

## Performance Requirements

- Support Intel Core i3 6th-generation laptops.
- Target computers with 4 GB RAM.
- Avoid unnecessary dependencies.
- Avoid heavy animations and background processes.
- Use pagination or virtualization for large tables.
- Use lazy loading where appropriate.
- Prioritize performance, stability, usability and appearance, in that order.

## Development Rules

- Use reusable components.
- Separate UI, business logic and data access.
- Preserve TypeScript type safety.
- Support Burmese Unicode and English.
- Do not hardcode database credentials.
- Do not commit confidential database files or records.
- Preserve original database IDs during migration.
- Keep the application compatible with future Tauri integration.
- Run lint and build checks after implementation.

## Documentation Rules

Update docs/PROGRESS.md after completing each development phase.

Record architectural decisions in docs/ARCHITECTURE.md.

Do not implement unconfirmed business requirements.

## Initial Database Scope

- Team
- TeamAndLeague

Preserve the relationship between these tables using their original Team IDs.

## UI Direction

Use a desktop-style ribbon navigation interface based on the original Soccer Sale Pro client application.

Keep the design lightweight, responsive and suitable for keyboard-based data entry.