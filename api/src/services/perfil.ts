import { getDivision } from "@/services/division";
import { getMensajesNuevos } from "@/services/mensaje";

export async function getPerfil(usuario) {

  usuario.division = await getDivision(usuario.division);
  usuario.mensajes = await getMensajesNuevos(usuario.id);

  return usuario;
}