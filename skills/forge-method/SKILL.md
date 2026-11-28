---
name: forge-method
description: How to approach any creative or design work on a Roblox game so that two requests never give the same generic result. Use before making or restyling anything with a look, a feel or a design choice (icons, UI, 3D models, maps, animations, effects, sound, economy, shop, onboarding, game ideas), even if the user asks in one line and does not mention style.
---

# Creative method

A one-line request ("make me some icons") leaves almost everything open. Filling the gaps with habits gives the same result for every game. This method fills them with choices that belong to this game.

Skip it for a bug fix or a precise change where nothing is left to choose.

## 1. Read what is already decided

Read `forge/direction.md` and `forge/history.md` in the project, if they exist. Look at the game itself (see `forge-explore`). Never ask for something these already answer.

## 2. Ask only what is missing

Ask in one message, at most five short questions, in the user's language. Give each question concrete options, plus "choose for me". Useful topics: genre, player age, platform, mood, references the user likes or dislikes, and what the result is for.

Then stop and wait for the answer. If the user said not to ask, or you are a worker with a brief, choose yourself and list your assumptions.

## 3. Study the genre

Before designing, work out how this kind of thing is solved in games like this one: layout, readability, sizes, what players expect. Use `http_get` or your search tools when available, and say so when you relied on memory only. Take principles, never copy another game's assets or layout.

## 4. Propose three directions that really differ

Each direction changes at least two of: shape language, color strategy, material or rendering, layout, tone. Three palettes of one design count as one direction. Give each a short name, two or three lines, and what it costs to build.

Do not reuse a direction listed in `forge/history.md` unless the user asks. Let the user pick or mix.

## 5. Write the direction down

Create or update `forge/direction.md`: style, colors (hex), shapes, fonts, sizes, naming and folder rules. Everything in one game follows it. Add one line per rejected or chosen proposal to `forge/history.md`.

## 6. Make it usable

- Name and group instances so a person finds them in the Explorer.
- Check phone sizes: text readable, touch targets large enough, nothing under the system buttons.
- Prefer one shared component or module over copies.

## 7. Judge your own result before showing it

Look at it (see `forge-verify`). Ask: would this look the same for any other game? Is it readable at the size players see it? Does it follow the direction file? Fix what fails, then present it with what you could not check.
