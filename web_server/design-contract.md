# Design Contract: NVIDIA LLM Report Collector

## Product Surface
- Web-based report viewer for NVIDIA LLM-related content
- Collects blog posts from NVIDIA developer blog and Nemotron pages
- Displays collected reports in a browsable list with detail view

## User's Job
- Browse collected NVIDIA LLM reports
- View report details (title, source, date, summary, full content)
- Trigger manual collection of new reports
- Search and filter reports

## Primary Action
- Click "수집" (Collect) button to fetch new reports
- Click a report row to open detail view

## Hierarchy
1. Top bar: Logo + Collect/Refresh buttons + Status badge
2. Left sidebar: Stats (count, last run), Search, Sort, Schedule info
3. Main area: Report list (rows) or Reader (detail view)

## Target Viewports
- Desktop: 1440x900
- Mobile: 390x844

## Design Direction
- **Tone**: Technical, dense, scannable - developer tool aesthetic
- **Palette**: Deep dark background (#0a0e14), NVIDIA green accent (#76b900), slate surfaces
- **Typography**: Space Grotesk (display) + IBM Plex Sans (body) + JetBrains Mono (data)
- **Layout**: IDE-inspired - top bar + left sidebar + main panel
- **Memorable detail**: Monospace data labels, terminal-like row layout, green accent on dark

## Content States
| State | Trigger | Visible Feedback | Safe Next Action |
|-------|---------|-----------------|-----------------|
| Loading | Page load / API call | Skeleton rows or spinner | Wait or cancel |
| Empty | No reports collected | Icon + message + CTA | Click Collect button |
| Error | API failure | Toast with error message | Retry |
| Partial | Some reports loaded | Show available + count | Continue browsing |
| Success | Collection complete | Toast + updated list | Browse new reports |
| Permission | N/A | N/A | N/A |