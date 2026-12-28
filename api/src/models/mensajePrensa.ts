import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";
import { v4 } from "uuid";

const schema = {
  id: {
    type: String,
    hashKey: true,
    default: v4
  },
  division: {
    type: Number,
    index: { global: true },
    required: true
  },
  usuario: {
    type: String,
    required: true
  },
  mensaje: {
    type: String,
    required: true
  },
}

export default dynamoose.model("hak_mensajePrensa", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type MensajePrensa = SchemaType<typeof schema>;