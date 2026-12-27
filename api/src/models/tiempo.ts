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
    type: Number,
    index: { global: true },
  },
  estado: {
    type: String,
    index: { global: true },
    default: "inactivo"
  },
}

export default dynamoose.model("hak_tiempos", new dynamoose.Schema(schema, { timestamps: true }), {
  // update: true,
  // create: true,
});

export type Tiempo = SchemaType<typeof schema>;