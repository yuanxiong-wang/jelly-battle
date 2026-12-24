# Rules and source coverage

Primary reference: [Jelly Battle — Flash Gaming Wiki](https://flashgaming.fandom.com/wiki/Jelly_Battle). Gameplay descriptions were checked against the indexed article on December 12, 2026. The direct page presented an access challenge. The implementation covers its core play loop, 16 special tiles, weapon values, buff effects and rank thresholds.

## Implementation choices where the wiki is silent

The article leaves exact buff lifetimes, partial healing, countdown seconds, distance metric, collision ties, bomb distribution, scoring and effect ordering unspecified. These local defaults complete those gaps:

- Start at 100 HP; normal movement reaches two keys in each direction.
- Easy/Medium/Hard selection timers: 15/12/8 seconds.
- Health restores 25 HP, capped at 100.
- Shield, Rage and Invisible last the acquisition turn plus two resolutions; taking damage reveals an invisible jelly. Jump lasts four movements. Reacquisition refreshes durations.
- Handbags activate on the next three resolutions. Distance uses the larger of horizontal and vertical separation, including diagonals.
- Existing Handbags resolve before expiry, followed by Teleport, De-Bonus, other tile effects and weapons. Weapon priority is Blast, Laser, Nuke, dropping attacks; ties use lower HP, then rightmost position. Eliminated attackers do not fire.
- Air Strike uses ten random board keys. Random Drop chooses uniformly among living opponents and then among its three objects. Invisibility conceals the sprite, but is not damage immunity or an exclusion from random attacks.
- Jelly Off equal rolls are broken randomly. Displacement prefers a free neighboring tile, falling back to another free board key. Shield blocks collision damage as well as mines and weapons.
- Teleport chooses an unoccupied board key and activates the destination icon once.
- De-Bonus clears Handbag, Shield, Rage, Jump and Invisible. The wiki's additional expiration sentence for this instantaneous effect is ambiguous, so it is not modeled as a persistent status.
- Local rank points award 100 per win, with no loss penalty. The original points formula is unspecified. Thresholds match the reference. No sudden death or off-board collision elimination.

## Visual effects

Action records come from resolved engine events. Strike (the Laser icon) uses a horizontal beam only, as requested; Handbag uses a full circular swing; the other weapons and mines show impact flashes, with damage numbers or shield blocks. Reduced-motion preferences suppress the circular motion. Cosmetic effects do not change damage.

## Scope

Single-player with three AI opponents, plus private rooms for four human players. Online play uses a new authoritative room server, not the original Flash network protocol.

## Requested gameplay overrides

Blast, Nuke, and Air Strike never damage the jelly that set them off. A bomb that lands on the caller leaves that jelly unharmed. Combat events name the source of each hit. Mines deal 30 damage to the jelly that steps on them.

Strike deals 25 damage only along the firing jelly’s row; columns are excluded from damage, animation and AI scoring. Freeze holds the chosen rival on the same key through their next resolution, including teleport and incoming collisions. A frozen jelly still receives tile effects and can attack. An ice outline and named event identify the target.

Pickup animations: Teleport records entry and exit positions plus the affected jelly; paired portals shrink and restore the character. Shield and Rage retain a visible bubble/aura until their bonuses expire. Healing pulses report the actual recovered HP, capped at full health. Super Jelly, Invisible, De-Bonus, Triple Jump and Handbag acquisition have distinct activation cues. Reduced-motion mode uses short static cues instead of moving or expanding effects.

## Full article audit — December 12, 2026

| Article section | Rebuild status / verification |
| --- | --- |
| Identity and history | Original 20:20 attribution retained; Gamenet publication, Flash platform, 2007 release and preservation history describe the original, not features to reproduce in HTML5. |
| Controls | Mouse selection implemented; keyboard support added. |
| Turn loop | Four jellies, timed selection, simultaneous movement, board shift and collision handling covered by engine/UI tests. |
| Difficulty | Three settings with decreasing selection time; seconds are local defaults. |
| Six weapons | Damage, range, duration and targeting covered by tests; Strike retains the explicit horizontal-only override. Air Strike now shows a plane; Random Drop depicts its selected object. |
| Six buffs | Acquisition, damage protection/reveal, movement restriction/extension, bonus removal and Rage checked. |
| Utility, trap, healing | Teleport, mines, partial recovery and full recovery checked. |
| Ranks | All thresholds tested; current rank and browser-local points are now visible during play. |
| Multiplayer | Four human players, invite lobby, ready/start, hidden move choices, authoritative turns, reconnect and rematches. New protocol. |
| External links / site categories | Reference links retained; wiki navigation and site metadata are not game mechanics. |

The article does not resolve the De-Bonus expiration sentence or specify exact healing, most durations, sequencing, randomness or scoring. The defaults above remain explicit. This audit does not establish byte-for-byte parity with the Flash game, and does not claim compatibility with the original multiplayer service.

Online turn rules: all four seats must be connected and ready to start. Shared 12-second turns resolve when all living humans lock or time expires; a locked jump cannot be changed. After a resolve, the next lock window opens five seconds later so clients can finish the turn animation. Absent inputs hold position. An eliminated first seat does not end the match. No pause, AI substitution or local rank points in online mode. The server persists room state and hides opponents’ selections, invisible coordinates, and the events or effects that would reveal those coordinates. Rooms must be created through the registry; unknown codes are rejected, and room creation is rate limited.
