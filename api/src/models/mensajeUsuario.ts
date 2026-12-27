import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  tipo: {
    type: String,
    index: { global: true },
  },
  mensaje: String,
  emisor: {
    type: String,
    index: { global: true },
    // required: true,
  },
  receptor: {
    type: String,
    index: { global: true },
    required: true,
  },
  asunto: {
    type: String,
    required: true,
  },
  leido: {
    type: Number,
    index: { global: true },
  },
}

export default dynamoose.model("hak_mensajeUsuario", new dynamoose.Schema(schema, { timestamps: true }), {
  // update: true,
  // create: true,
});

export type MensajeUsuario = SchemaType<typeof schema>;