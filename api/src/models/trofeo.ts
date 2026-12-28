import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  usuario: {
    type: String,
    index: { global: true },
  },
  tipo: {
    type: String,
    index: { global: true },
  },
  rango: {
    type: Number,
    index: { global: true },
  },
  fecha: Number,
}

export default dynamoose.model("hak_trofeos", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type Trofeo = SchemaType<typeof schema>;