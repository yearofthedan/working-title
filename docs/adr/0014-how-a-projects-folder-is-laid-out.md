# 14. How a project's folder is laid out

Assessed: 2026-12-12

## Context

How are a project's pieces, its own fields, its links and its chapters arranged in its folder?

- **Restore source.** The folder is the source for restoring the project ([record 11](0011-which-copy-of-the-work-the-app-trusts.md)), so it must hold everything: every piece, the project's own fields, links and chapters.
- **Restructuring.** Pieces are restructured often: beats added and removed, scenes moved between beats.
- **File API.** The browser's file API has no reliable directory move.
- **Contained damage.** A write that goes wrong should damage one piece, not the whole plan.
- **Readable prose.** The prose is readable in the folder; the plan's structure need not be ([your folder](../product/your-folder.md)).
- **Size.** A restore reads the whole folder, at the design size ([architecture](../architecture.md#quality-targets)).

## Options considered

| Option | Restore source | Restructuring | File API | Contained damage | Readable prose | Size |
| --- | --- | --- | --- | --- | --- | --- |
| A file per piece, in flat folders by type, its structure in its frontmatter | Yes, with a project file at the root | A frontmatter change only | No moves needed | One piece | Each piece's prose in its file | One small read per piece |
| A file per piece for the prose, and one project file holding the whole structure | Yes | One file rewritten | No moves needed | A bad write to the project file loses the whole plan | Each piece's prose in its file | One small read per piece, and one large one |
| Files nested by the tree | Yes | Many files move | Copy then delete for every move | One piece | Each piece's prose in its file | One small read per piece |
| One project file holding everything, as JSON | Yes | Fine | Fine | The whole project | No | The whole file rewritten on each save |

## Decision

Each piece is one Markdown file, in flat folders by type. A piece's structure (its ID, type, parent and order) lives in its file's frontmatter, never in folder paths or filenames. A project file at the root holds the project's own fields, such as its title, method and version, and marks the folder as a project. Links and chapters are separate files at the root.

Restructuring and the file API decided against nesting by the tree: every restructure would be a move the API cannot make reliably. Contained damage decided against one file holding the whole structure, and readable prose against one project file holding everything.

## Consequences

Renaming a piece or the project never moves a file. A restructure changes the frontmatter of the pieces it moves. A restore reads every file. A copy of a piece's file, saved when the writer settles a change made outside the app ([your folder](../product/your-folder.md)), has the same ID and frontmatter as the piece. A restore must recognise it as a copy and not read it as a second piece.

## Holds while

- Checked: the browser's file API has no reliable directory move. Wrong if it gains one, which brings nesting by the tree back as an option.
- Decided: the prose is readable in the folder, and the plan's structure need not be ([your folder](../product/your-folder.md)).
- Assumed: reading every file to restore a project at the design size stays inside the start-up target ([architecture](../architecture.md#quality-targets)). Wrong if a restore at the design size is slow.
