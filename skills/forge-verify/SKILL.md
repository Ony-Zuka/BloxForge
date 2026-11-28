---
name: forge-verify
description: Prove that a change works in a Roblox game and report it honestly. Use before saying any Roblox task is done, fixed or ready, including UI, scripts, models and effects, and before reporting back to a master agent.
---

# Verify before "done"

Writing code is not evidence that it works. Choose the checks that match the change, run them, and report what happened.

## Decide the checks first

Write down what must be true when the change works, in terms you can observe ("buying with 50 coins removes 50 coins and gives the item", "buying with 0 coins gives nothing"). Include at least one failure case.

## Run them

- Behavior: `start_stop_play` (true), act with `character_navigation`, `user_mouse_input`, `user_keyboard_input` or `execute_luau` (`Server` or `Client`), read `get_console_output`, then `start_stop_play` (false). Always stop the playtest you started.
- Looks: `screen_capture`, then really look: overlap, clipping, unreadable text, wrong scale, floating parts. `screen_capture` shows edit time. For what appears only while playing, check values with `execute_luau` in `Client` and tell the user what to look at.
- Server rules: try the bad input (missing, negative, too large, wrong type, sent twice) on every RemoteEvent you touched.

If a check fails, fix and run it again. After two failed fixes, stop and explain what you know.

## Report

Use these three lines, none left out:

- Verified: what you observed.
- Failed: what does not work.
- Not checked: what you could not test, and why.

A skipped check goes under "Not checked", never under "Verified". "No error in the console" only means no error was printed.
