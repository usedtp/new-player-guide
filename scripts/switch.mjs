// "Fade and switch off" (story 7): a player can turn the whole guide off. While it is off nothing shows for them: no
// dock, no ideas panel, no cards, no Build on it ideas, no questions on joining. They turn it back on in About me
// (Game Settings, Configure Settings, New Player Guide). Saved on the player's own User, so it follows them.
import { MODULE_ID } from "./id.mjs";

export const OFF_FLAG = "guideOff";

/** Whether the guide shows for this user. */
export const guideOn = (user = game.user) => !user?.getFlag?.(MODULE_ID, OFF_FLAG);

/** Turn the guide on or off for this user. */
export async function setGuide(user, on) {
  if (on) await user.unsetFlag(MODULE_ID, OFF_FLAG);
  else await user.setFlag(MODULE_ID, OFF_FLAG, true);
  return guideOn(user);
}
