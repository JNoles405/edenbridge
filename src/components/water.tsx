"use client";

import { BATH_CARE, BATH_REACH, MAP_SIZE, WATER_REACH, bathNear, hasWater, isHome, waterNear, waterworks, type Building, type GameState } from "@/game";

import { Rich } from "./glyph";
/** Whether water runs here, whom it serves, and how to bring it if it does not (game/waterworks.ts). */
export function WaterView({ state, building }: { state: GameState; building: Building }) {
  const works = waterworks(state), duct = building.type === "aqueduct";
  const wet = duct ? !!works.tiles.get(building.y * MAP_SIZE + building.x) : hasWater(state, building);
  const homes = state.buildings.filter((b) => isHome(b.type) && b.level >= 1);
  const served = homes.filter((b) => waterNear(state, b)).length, bathers = homes.filter((b) => bathNear(state, b)).length;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100"><Rich>💧 Running water</Rich></span>
        <span className={wet ? "text-sky-300" : "text-amber-200"}>{wet ? "Flowing" : "Dry"}</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">
        {!wet && (duct
          ? "Start the arches beside the river or a pond, then carry them on tile by tile. They step over one road or wall tile by themselves."
          : "Bring an aqueduct up to one of its sides, starting from the river or a pond.")}
        {wet && duct && (works.fed.size ? `It feeds ${works.fed.size} fountain${works.fed.size === 1 ? "" : "s"} and baths.` : "It feeds nothing yet: end it beside a fountain or a bathhouse.")}
        {wet && building.type === "fountain" && `Homes within ${WATER_REACH} tiles need no well or drain, and fires there are out twice as fast as at a well.`}
        {wet && building.type === "bathhouse" && ((building.workers ?? 0) > 0 ? `Homes within ${BATH_REACH} tiles come to bathe and fall ill ${Math.round(BATH_CARE * 100)}% less often.` : "It needs attendants to open.")}
      </p>
      {wet && <p className="mt-1 text-xs text-stone-400">{served} of {homes.length} homes near running water · {bathers} near a bathhouse</p>}
    </div>
  );
}
