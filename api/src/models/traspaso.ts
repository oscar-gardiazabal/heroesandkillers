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
  pujaMax: Number
}

export default dynamoose.model("hak_traspasos", new dynamoose.Schema(schema, { timestamps: true }), {
  // update: true,
  // create: true,
});

export type Traspaso = SchemaType<typeof schema>;