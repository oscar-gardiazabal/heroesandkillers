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

  const tiempos = await TiempoModel.scan({ nombreId }).exec();
  let tiempo: any = tiempos.length && tiempos[0];

  if (!tiempo) {
    tiempo = await TiempoModel.create({ nombreId })
  } else {
    console.log("El tiempo ya existe");
  }

  return tiempo;
}
