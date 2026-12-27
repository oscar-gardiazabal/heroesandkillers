import MensajeUsuarioModel from "@/models/mensajeUsuario";

export async function getMensajesNuevos(id): Promise<number> {
  const count = await MensajeUsuarioModel.scan({ receptor: id, leido: 0 }).count().exec();
  return count;
}

export async function setPremioBatalla(ganador: string, perdedor: string, premio: number) {
  console.log("setPremioBatalla");

  return await MensajeUsuarioModel.create({
    receptor: ganador,
    asunto: "Batalla contra " + perdedor,
    mensaje: "Has saqueado un tesoro de " + premio + " monedas."
  });
}