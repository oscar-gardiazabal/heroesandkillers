import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  criatura: {
    type: String,
    index: { global: true },
    required: true
  },
  vendedor: {
    type: String,
    index: { global: true },
    required: true
  },
  comprador: {
    type: String,
    index: { global: true },
  },
  valor: Number,
  precio: Number,
  pujas: String,
  pujaMax: Number,
  escrowed: {
    type: Number,
    default: 0,
  },
}

export default dynamoose.model("hak_traspasos", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type Traspaso = SchemaType<typeof schema>;