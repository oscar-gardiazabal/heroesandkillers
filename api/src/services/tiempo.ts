import TiempoModel from "@/models/tiempo";

export async function loadTiempo(nombreId: string) {
  try {
    const tiempoDoc = await TiempoModel.get(nombreId);
    if (tiempoDoc) {
      return tiempoDoc.toJSON();
    }
  } catch (_) {}

  const dia = Math.floor(Date.now() / 86400000);
  const created = await TiempoModel.create({ nombreId, dia, estado: "" });
  return typeof (created as any).toJSON === "function"
    ? (created as any).toJSON()
    : created;
}

export async function createTiempo(nombreId: string) {
  return loadTiempo(nombreId);
}
