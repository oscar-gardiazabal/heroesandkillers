import MensajeUsuarioModel from "@/models/mensajeUsuario";

export async function getMensajesNuevos(id: string): Promise<number> {
  const count = await MensajeUsuarioModel.scan({ receptor: id, leido: 0 }).count().exec();
  return Number(count && count.count) || 0;
}

export async function setPremioBatalla(ganador: string, perdedor: string, premio: number) {
  return await MensajeUsuarioModel.create({
    receptor: ganador,
    asunto: "Batalla contra " + perdedor,
    mensaje: "Has saqueado un tesoro de " + premio + " monedas.",
    leido: 0,
  });
}