"""
Peblo TV Mini — Validation report service.

Produces a report of everything currently blocking publish,
grouped by show, with human-readable messages an editor can act on
without asking an engineer.
"""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from app.models import Show, Season, Episode, Artwork, ContentStatus, ArtworkType
from app.schemas import ValidationIssue, ValidationReport, ALLOWED_SECTIONS


async def build_validation_report(db: AsyncSession) -> ValidationReport:
    """
    Check all shows and episodes for issues that would block publishing.
    Returns a structured report grouped by show.
    """
    issues = []

    # Load all shows with their seasons, episodes, and artworks
    result = await db.execute(
        select(Show)
        .options(
            selectinload(Show.seasons).selectinload(Season.episodes).selectinload(Episode.artworks),
            selectinload(Show.artworks),
        )
        .order_by(Show.title)
    )
    shows = result.scalars().unique().all()

    for show in shows:
        # --- Show-level checks ---

        # 1. Published show without a section
        if show.status == ContentStatus.published and not show.section:
            issues.append(ValidationIssue(
                level="error",
                show_title=show.title,
                show_slug=show.slug, show_id=show.id,
                message=f"No section assigned to '{show.title}'.",
                suggestion=f"Choose a section (featured, series, minisodes, or songs) before publishing."
            ))

        # 2. Published show with invalid section
        if show.section and show.section not in ALLOWED_SECTIONS:
            issues.append(ValidationIssue(
                level="error",
                show_title=show.title,
                show_slug=show.slug, show_id=show.id,
                message=f"Section '{show.section}' is not valid.",
                suggestion=f"Choose from: {', '.join(ALLOWED_SECTIONS)}."
            ))

        # 3. Show-level artwork check
        show_artwork_types = {a.artwork_type.value if isinstance(a.artwork_type, ArtworkType) else a.artwork_type for a in show.artworks if a.episode_id is None}
        if show.status == ContentStatus.published:
            missing_show_art = {"poster", "banner", "thumbnail"} - show_artwork_types
            if missing_show_art:
                issues.append(ValidationIssue(
                    level="warning",
                    show_title=show.title,
                    show_slug=show.slug, show_id=show.id,
                    message=f"Show '{show.title}' is missing show-level artwork: {', '.join(sorted(missing_show_art))}.",
                    suggestion="Upload the missing artwork types for the show."
                ))

        # --- Episode-level checks ---
        for season in show.seasons:
            for episode in season.episodes:
                ep_label = f"S{season.season_number}E{episode.episode_number} '{episode.episode_title}'"

                # 4. Published episode without duration
                if episode.status == ContentStatus.published and not episode.duration_seconds:
                    issues.append(ValidationIssue(
                        level="warning",
                        show_title=show.title,
                        show_slug=show.slug, show_id=show.id,
                        episode_id=episode.id,
                        episode_title=episode.episode_title,
                        message=f"{ep_label}: No duration set.",
                        suggestion="Add the episode duration in seconds before publishing."
                    ))

                # 5. Published episode without artwork
                ep_artwork_types = {
                    a.artwork_type.value if isinstance(a.artwork_type, ArtworkType) else a.artwork_type
                    for a in episode.artworks
                }
                if episode.status == ContentStatus.published:
                    missing_art = {"poster", "banner", "thumbnail"} - ep_artwork_types
                    if missing_art:
                        issues.append(ValidationIssue(
                            level="warning",
                            show_title=show.title,
                            show_slug=show.slug, show_id=show.id,
                            episode_id=episode.id,
                            episode_title=episode.episode_title,
                            message=f"{ep_label}: Missing artwork — {', '.join(sorted(missing_art))}.",
                            suggestion=f"Upload {', '.join(sorted(missing_art))} artwork for this episode."
                        ))

                # 6. Episode title casing issues
                title = episode.episode_title
                if title == title.upper() and len(title) > 3:
                    issues.append(ValidationIssue(
                        level="warning",
                        show_title=show.title,
                        show_slug=show.slug, show_id=show.id,
                        episode_id=episode.id,
                        episode_title=episode.episode_title,
                        message=f"{ep_label}: Title is ALL CAPS — '{title}'.",
                        suggestion="Consider using title case (e.g., 'A Bridge Of Stones')."
                    ))
                elif title == title.lower() and len(title) > 3:
                    issues.append(ValidationIssue(
                        level="warning",
                        show_title=show.title,
                        show_slug=show.slug, show_id=show.id,
                        episode_id=episode.id,
                        episode_title=episode.episode_title,
                        message=f"{ep_label}: Title is all lowercase — '{title}'.",
                        suggestion="Consider using title case (e.g., 'Rain On The Roof')."
                    ))

    # --- Cross-episode checks ---

    # 7. Duplicate (content_group, language) — check in DB
    dup_result = await db.execute(
        select(
            Episode.content_group,
            Episode.language,
            func.count(Episode.id).label("cnt")
        )
        .group_by(Episode.content_group, Episode.language)
        .having(func.count(Episode.id) > 1)
    )
    duplicates = dup_result.all()

    for dup in duplicates:
        # Find the actual episodes involved
        dup_eps_result = await db.execute(
            select(Episode)
            .options(selectinload(Episode.show))
            .where(
                Episode.content_group == dup.content_group,
                Episode.language == dup.language
            )
        )
        dup_episodes = dup_eps_result.scalars().all()
        ep_ids = ", ".join([f"ep #{e.id}" for e in dup_episodes])

        issues.append(ValidationIssue(
            level="error",
            show_title=dup_episodes[0].show.title if dup_episodes else "Unknown",
            show_slug=dup_episodes[0].show.slug if dup_episodes else "unknown",
            message=f"Duplicate: content_group '{dup.content_group}' + language '{dup.language}' "
                    f"appears {dup.cnt} times ({ep_ids}).",
            suggestion=f"Only one episode per language is allowed for each content group. "
                       f"Remove or reassign the duplicate."
        ))

    # Count errors vs warnings
    errors = [i for i in issues if i.level == "error"]
    warnings = [i for i in issues if i.level == "warning"]

    return ValidationReport(
        is_publishable=len(errors) == 0,
        blocking_count=len(errors),
        warning_count=len(warnings),
        issues=issues
    )
