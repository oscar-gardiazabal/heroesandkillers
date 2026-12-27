import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  oro: Number,
  entreno: String,
  alin: String,
  alinAcad: String,
  fichajes: String,
  economia: String,
  estad: String,
  puntos: String,
  posicion: {
    type: Number,
    index: { global: true },
    required: true
  },
  division: {
    type: Number,
    required: true
  },
  activo: {
    type: Number,
    index: { global: true },
  },
  cons: String,
  graficos: String,
  pujas: String,
  academia: String,
  //
  username: {
    type: String,
    index: { global: true },
    required: true
  },
  div: {
    type: Number,
    index: { global: true },
    required: true
  },
  mensajes: Number,
}

const UserModel = dynamoose.model("hak_usuarios", new dynamoose.Schema(schema, { timestamps: true }), {
  // update: true, //BUGGED
  // create: true
});

export default UserModel

export type Usuario = SchemaType<typeof schema>;