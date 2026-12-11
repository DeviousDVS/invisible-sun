/**
 * Invisible Sun — a combatant, as Action Mode needs one to behave
 *
 * One thing differs from core, and it is what happens to the floor when the
 * combatant holding it is deleted.
 *
 * ── Why core's answer is the wrong one here ──
 * Core treats `Combat#turn` as a running order, so when the combatant whose turn
 * it is leaves, the turn passes to whoever sorts next — `_preDeleteOperation`
 * finds the next survivor and asks the server to move the turn to them.
 *
 * In Action Mode `turn` is not a running order. It is the floor, and the floor
 * is taken, never passed. Handing it on gives narrative control to somebody who
 * did not ask for it — an NPC, or a character who has already acted this round,
 * which the rules forbid outright; core's survivor test skips only the defeated.
 *
 * So when the holder goes, the floor comes free, exactly as if they had pressed
 * Done. Turn events fire as they do for a release.
 *
 * ── Why this was invisible until 14.370 ──
 * Core's survivor search compared against `this.turn` — the static
 * `Combatant.turn`, which is undefined — so it never found anyone and quietly
 * did nothing, which happened to be right. 14.370 fixed the reference (#14912)
 * and the handoff began to work.
 *
 * ── Why it has to be said here and not repaired afterwards ──
 * ISUNCombat#setupTurns already holds the floor by identity, so on every client
 * that sees the deletion the floor reads as free. But the server persists the
 * handoff as part of the delete itself, and the only thing that wrote it back
 * was ISUNCombat#persistFloor — which runs on the active GM's client. A player
 * may delete a combatant they own; with no GM online the stored floor stayed
 * with the survivor, and everyone who loaded the world afterwards saw it there.
 *
 * Saying `null` in the operation makes the server persist a free floor in the
 * same write as the deletion, with or without a GM at the table.
 */
export class ISUNCombatant extends Combatant {

  /** @inheritDoc */
  static async _preDeleteOperation(documents, operation, user) {
    const allowed = await super._preDeleteOperation(documents, operation, user);
    if (allowed === false) return false;

    const holder = operation.parent?.combatant;
    if (holder && operation.ids.includes(holder.id)) {
      operation.combatTurn = null;
      operation.turnEvents = true;
    }
  }
}
