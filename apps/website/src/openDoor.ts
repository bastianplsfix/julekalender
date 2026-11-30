/** Brukes bare fra serverkode, fordi den henter innholdet i lukene. */
import { type Door, findDoor, isOpen } from "./calendar";
import { requestTime } from "./clock";
import { doorContent } from "./doors";
import type { DoorContent } from "./puzzles/types";

/** Luken og innholdet for `dag`, men bare hvis luken finnes, har innhold og har åpnet. */
export function openDoor(
  dag: string | undefined,
  request: Request,
): { door: Door; content: DoorContent } | undefined {
  const door = dag && /^\d{1,2}$/.test(dag) ? findDoor(Number(dag)) : undefined;
  if (!door || !isOpen(door, requestTime(request))) return undefined;
  const content = doorContent(door.day);
  return content ? { door, content } : undefined;
}
