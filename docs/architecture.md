# DiceThrownReborn architecture

The browser, console and simulation share one in-memory, two-player engine. [CLAUDE.md](../CLAUDE.md) describes the engineering rules.

## Running the game

Open [index.html](../index.html) directly. The checked-in [game.js](../game.js) bundle runs offline. **New match** offers either hero against the computer or both seats on one device. Local play uses open hands with a switch button. Refreshing the page starts over.

For development, install dependencies with `npm ci`. Run `npm test` and rebuild with `npm run build` after changing the source. The Pages workflow tests and builds on Node 22 and publishes the page, bundle, stylesheet and two board images.

Run `node src/console/main.js` to play both seats by entering numbered actions. Enter `quit` to leave. Run `node src/main.js` for an automated match through victory.

## Dependency direction and ownership

| Boundary | Implementation |
| --- | --- |
| Presentation | [Browser](../src/view/browser.js), [console](../src/console/main.js) and [simulation](../src/main.js) render detached data and submit selected actions. [Computer play](../src/view/choose.js) chooses from the same actions. |
| Composition | [createGame](../src/createGame.js) builds fresh players, decks, pending effects, session, history and handlers. It accepts a random function returning a number in [0, 1) and a flag for which hero starts. The factory closure provides a single-match repository with a checked local ID. |
| Application | Each [command service](../src/services/) resolves the session through its injected repository. [MatchQueryService](../src/services/MatchQueryService.js) copies display state and legal choices without returning entities or executable effects. |
| Domain | [GameSession](../src/entities/GameSession.js) owns participants, turn order, phase, dice, command validation and victory. [Player](../src/entities/Player.js) owns health, CP, piles, status stacks, upgrades and [PendingEffect](../src/entities/common/PendingEffect.js). |
| Character definitions | [Barbarian](../src/entities/barbarian/abilities/index.js) and [Moon Elf](../src/entities/moonelf/abilities/index.js) compose [Ability](../src/entities/Ability.js) strategies from symbol counts, numeric runs and matching faces. [Card](../src/entities/Card.js) produces legal target choices with deferred effects. |

Only the factory holds the live session for an adapter. The two hero names identify the seats within this fixed matchup. Dice use positions within the current roll. A roll command selects a unique nonempty subset, with all dice required on the first attempt. Each command rechecks the same list of actions the query uses, including actor, card ownership, costs, target and dice. The domain rechecks ability eligibility on execution.

## Turn lifecycle

1. The starter enters Main I. Subsequent turns grant one CP and one card unless Concussion consumes income. Both Main phases permit sales, upgrades and main actions.
2. Offense starts with three attempts, reduced by Entangle. A player can select an eligible ability or pass after rolling. Blind checks at the end of offense.
3. Attack stages effects and permits attack modifiers. Ordinary damage opens Defense for one roll using the defender's ability. Undefendable attacks skip the defensive roll. Opponents can change dice before activation. Stun and ultimates lock their responses after activation.
4. Response allows prevention and Evasive. Resolution applies pending effects once to both seats and checks victory, including simultaneous defeat. Reckless returns damage only on a successful hit. A qualifying Head Bash opens a follow-up window. Stun grants another offense against the same surviving opponent.
5. Main II enforces the six-card limit before advancing to the next turn.

## Rules and scope

[Barbarian notes](../src/assets/reference/barbarian/barbarian.md) and [Moon Elf notes](../src/assets/reference/moonelf/moonelf.md) supply the [board and card data](../src/data/). The filmed Moon Elf values take priority over the photo. Each deck has 18 shared actions, four hero actions and ten upgrades. Playing level III directly costs full price. Improving level II costs the difference.

The duel starts at 50 health, two CP and four cards each. Healing caps at 60, CP at 15. The starter skips first income. The discard pile is shuffled back when a draw needs it. Targeted adds two once, including when an ability inflicts it before damage. Random bonus rolls and status checks resolve immediately. Die edits apply to the displayed offensive or defensive roll. Try, Try Again selects one or two rerolls in advance, including the same die twice. There is no network or persistent match storage.

## Verification

[Match tests](../test/match.test.js) use controlled dice and seeded games to check deck coverage, ability installation, defenses, timing, isolation, rejected actions, query purity and victory. [Straight tests](../test/straight.test.js) cover gaps, duplicates and roll order.
