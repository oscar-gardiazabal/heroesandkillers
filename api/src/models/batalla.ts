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
  calculos: {
    type: Number,
    default: 0
  },
  eqLocId: {
    type: String,
    index: { global: true },
    required: true
  },
  eqVisId: {
    type: String,
    index: { global: true },
    required: true
  },
  alinLoc: String,
  alinVis: String,
  fecha: {
    type: Number,
    index: { global: true },
    required: true
  },
  tipo: {
    type: String,
    required: true
  },
  resultado: String,
  res: String,
  // res2: String,
  // res3: String,
  den: Number,
}

const BatallaModel = dynamoose.model("hak_batallas", new dynamoose.Schema(schema, { timestamps: true }), {
  create: process.env.NODE_ENV !== "production",
  waitForActive: {
    enabled: false,
    check: { timeout: 180000, frequency: 1000 },
  },
});

export default BatallaModel

export type Batalla = SchemaType<typeof schema>;