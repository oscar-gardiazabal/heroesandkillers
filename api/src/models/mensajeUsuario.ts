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
    default: 0,
  },
}

export default dynamoose.model("hak_mensajeUsuario", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type MensajeUsuario = SchemaType<typeof schema>;