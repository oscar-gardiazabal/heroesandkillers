import DivisionModel from "@/models/division";
import BatallaModel, { Batalla } from "@/models/batalla";

import { getCalendarioDivision } from "@/services/calendario";
import {
  setResultadoBatalla,
  recalcularPuntosDivision,
  claimBattleForCalculation,
  releaseBattleCalculationLock,
} from "@/services/batalla";
import { calcularBatalla1 } from "@/services/batallaCalculo";
import { guardarEquipo, comprobarEntreno } from "@/services/criaturas";
import { resolveExpiredAuctionsAndRestock } from "@/services/traspasos";

const DEFAULT_INTERVAL_MS = 10 * 60 * 1000;
const MAX_BATTLES_PER_DIVISION = 5;

let isRunning = false;
let timerHandle: NodeJS.Timeout | null = null;

async function processDueBattles(): Promise<number> {
  const divisionsRaw = ((await DivisionModel.scan()
    .attributes(["division"])
    .all()
    .exec()) || []) as any[];

  const divisionIds = Array.from(
    new Set(
      divisionsRaw
        .map((d) => Number(d.division))
        .filter((d) => Number.isFinite(d) && d > 0)
    )
  ).sort((a, b) => a - b);

  const nowSec = Math.floor(Date.now() / 1000);
  let totalCalculated = 0;

  for (const division of divisionIds) {
    try {
      const dueRaw = ((await BatallaModel.scan({
        calculos: 0,
        division,
        fecha: { le: nowSec },
      }).all().exec()) || []) as any[];

      const due = dueRaw
        .map((b) => (typeof b.toJSON === "function" ? b.toJSON() : b) as Batalla)
        .filter((b) => b.eqLocId && b.eqVisId)
        .sort((a, b) => Number(a.fecha || 0) - Number(b.fecha || 0))
        .slice(0, MAX_BATTLES_PER_DIVISION);

      let calculatedLeagueInDiv = false;
      for (const batalla of due) {
        const claimed = await claimBattleForCalculation(batalla.id);
        if (!claimed) continue;

        try {
          if (!batalla.alinLoc) {
            const alinLoc = await guardarEquipo(batalla.eqLocId, batalla.tipo);
            batalla.alinLoc = JSON.stringify(alinLoc);
          }
          if (!batalla.alinVis) {
            const alinVis = await guardarEquipo(batalla.eqVisId, batalla.tipo);
            batalla.alinVis = JSON.stringify(alinVis);
          }
          const result = await calcularBatalla1(batalla);
          await setResultadoBatalla(
            batalla.id,
            result,
            batalla.alinLoc,
            batalla.alinVis
          );
          totalCalculated++;
          if (batalla.tipo === "liga") {
            calculatedLeagueInDiv = true;
          }
        } catch (battleErr) {
          await releaseBattleCalculationLock(batalla.id);
          throw battleErr;
        }
      }

      if (calculatedLeagueInDiv) {
        await recalcularPuntosDivision(division);
      }

      await getCalendarioDivision(division);
    } catch (err) {
      console.error("[scheduler] division cycle error:", division, err);
    }
  }

  return totalCalculated;
}

export async function runGameSchedulerTick(): Promise<{
  battlesCalculated: number;
  auctionsResolved: number;
  auctionsSeeded: number;
}> {
  if (isRunning) {
    return { battlesCalculated: 0, auctionsResolved: 0, auctionsSeeded: 0 };
  }
  isRunning = true;
  try {
    const battlesCalculated = await processDueBattles();
    const { resolved: auctionsResolved, seeded: auctionsSeeded } =
      await resolveExpiredAuctionsAndRestock();

    try {
      await comprobarEntreno("scheduler");
    } catch (err) {
      console.error("[scheduler] entreno error:", err);
    }

    if (battlesCalculated || auctionsResolved || auctionsSeeded) {
      console.log(
        `[scheduler] tick complete: battles=${battlesCalculated}, auctionsResolved=${auctionsResolved}, auctionsSeeded=${auctionsSeeded}`
      );
    }

    return { battlesCalculated, auctionsResolved, auctionsSeeded };
  } finally {
    isRunning = false;
  }
}

export function startGameScheduler(intervalMs = DEFAULT_INTERVAL_MS): void {
  if (timerHandle) return;
  setTimeout(() => {
    runGameSchedulerTick().catch((err) =>
      console.error("[scheduler] initial tick error:", err)
    );
  }, 15000);

  timerHandle = setInterval(() => {
    runGameSchedulerTick().catch((err) =>
      console.error("[scheduler] periodic tick error:", err)
    );
  }, intervalMs);

  if (typeof timerHandle.unref === "function") {
    timerHandle.unref();
  }
}
