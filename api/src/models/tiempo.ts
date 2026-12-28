import * as dynamoose from "dynamoose";
import { SchemaType } from "./types";

const schema = {
  // id: {
  //   type: String,
  //   hashKey: true,
  // },
  nombreId: {
    type: String,
    hashKey: true,
    // index: { global: true },
  },
  dia: {
    type: Number,
    index: { global: true },
  },
  editorId: {
    type: String,
    index: { global: true },
  },
  estado: {
    type: String,
    index: { global: true },
    default: "inactivo"
  },
}

export default dynamoose.model("hak_tiempos", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export type Tiempo = SchemaType<typeof schema>;