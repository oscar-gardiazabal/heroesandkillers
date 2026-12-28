import { v4 } from "uuid";

import TraspasoModel from "@/models/traspaso";
import CriaturaModel from "@/models/criatura";
import UsuarioModel from "@/models/usuario";
import { crearCriaturaMazmorra } from "@/services/criaturas";

export const AUCTION_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_DUNGEON_AUCTIONS = 10;

export async function seedMazmorras(count = MIN_DUNGEON_AUCTIONS) {
  const created: any[] = [];
  for (let i = 0; i < count; i++) {
    const criaturaData: any = await crearCriaturaMazmorra();
    const precio = Math.max(50, Number(criaturaData.precio) || 50);
    const criaturaId = v4();
    criaturaData.id = criaturaId;
    criaturaData.precio = precio;
    criaturaData.usuario = "mazmorras";
    criaturaData.esAcademia = 0;

    const criaturaDoc = await CriaturaModel.create(criaturaData);
    const criatura = criaturaDoc.toJSON() as any;
    criatura.id = criatura.id || criaturaId;

    const traspasoId = v4();
    const traspasoDoc = await TraspasoModel.create({
      id: traspasoId,
      criatura: criatura.id,
      vendedor: "mazmorras",
      valor: precio,
      precio,
      pujas: "0," + precio + ";",
      pujaMax: 0,
      escrowed: 1,
    });
    const traspaso = traspasoDoc.toJSON() as any;
    traspaso.id = traspaso.id || traspasoId;
    created.push({ traspaso, criatura });
  }
  return created;
}

export function formatMazmorraItem(traspaso: any, criatura: any) {
  return Object.assign({}, criatura, {
    id: criatura.id,
    traspasoId: traspaso.id,
    vendedor: traspaso.vendedor,
    comprador: traspaso.comprador || "",
    valor: traspaso.valor || criatura.precio || 50,
    precio: traspaso.precio || criatura.precio || 50,
    pujaMax: traspaso.pujaMax || 0,
    pujas: traspaso.pujas || "",
  });
}

export async function resolveExpiredAuctionsAndRestock(): Promise<{
  resolved: number;
  seeded: number;
}> {
  const nowMs = Date.now();
  const traspasos = ((await TraspasoModel.scan().all().exec()) || []) as any[];
  let activeCount = 0;
  let resolved = 0;

  for (const doc of traspasos) {
    const traspaso = typeof doc.toJSON === "function" ? doc.toJSON() : doc;
    const createdAtMs = traspaso.createdAt
      ? new Date(traspaso.createdAt).getTime()
      : 0;
    const isExpired = createdAtMs > 0 && nowMs - createdAtMs >= AUCTION_TTL_MS;

    if (!isExpired) {
      activeCount++;
      continue;
    }

    const buyerId = traspaso.comprador;
    const sellerId = traspaso.vendedor;
    const finalPrice = Number(traspaso.pujaMax || 0);
    const baseValor = Number(traspaso.valor || 50);
    const isEscrowed = Number(traspaso.escrowed || 0) === 1;
    let transferred = false;

    if (buyerId && finalPrice > 0) {
      try {
        const buyerDoc = await UsuarioModel.get(buyerId);
        const buyer = buyerDoc && (buyerDoc.toJSON() as any);
        const canSettle = buyer && (isEscrowed || (Number(buyer.oro) || 0) >= finalPrice);
        if (canSettle) {
          if (!isEscrowed) {
            await UsuarioModel.update(
              { id: buyerId },
              { oro: (Number(buyer.oro) || 0) - finalPrice }
            );
          }

          // Human sellers already received baseValor upfront when listing; only pay surplus above baseValor.
          const surplus = Math.max(0, finalPrice - baseValor);
          if (sellerId && sellerId !== "mazmorras" && surplus > 0) {
            const sellerDoc = await UsuarioModel.get(sellerId);
            const seller = sellerDoc && (sellerDoc.toJSON() as any);
            if (seller) {
              await UsuarioModel.update(
                { id: sellerId },
                { oro: (Number(seller.oro) || 0) + surplus }
              );
            }
          }

          await CriaturaModel.update(
            { id: traspaso.criatura },
            { usuario: buyerId, esAcademia: 0 }
          );
          transferred = true;
        }
      } catch (err) {
        console.error("Error settling auction", traspaso.id, err);
      }
    }

    if (!transferred) {
      try {
        await CriaturaModel.delete({ id: traspaso.criatura });
      } catch (_) {}
    }

    await TraspasoModel.delete({ id: traspaso.id });
    resolved++;
  }

  let seeded = 0;
  if (activeCount < MIN_DUNGEON_AUCTIONS) {
    const needed = MIN_DUNGEON_AUCTIONS - activeCount;
    await seedMazmorras(needed);
    seeded = needed;
  }

  return { resolved, seeded };
}
